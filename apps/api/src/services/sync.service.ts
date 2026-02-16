import { prisma } from '../utils/prisma';
import { githubService } from './github.service';
import { refactoringMinerService } from './refactoring-miner.service';
import { churnAnalyticsService } from './churn-analytics.service';
import { releaseAnalyticsService } from './release-analytics.service';
import { testDataService } from './test-data.service';
import { logger } from '../utils/logger';
import { SyncJobStatus } from '@github-analytics/shared';

export interface SyncOptions {
  owner: string;
  name: string;
  from?: Date;
  to?: Date;
  branches?: string[];
}

export class SyncService {
  async startSync(options: SyncOptions): Promise<string> {
    const { owner, name, from, to, branches = [] } = options;

    // Get or create repository
    const repoData = await githubService.getRepository(owner, name);
    const repository = await prisma.repository.upsert({
      where: { owner_name: { owner, name } },
      update: {
        fullName: repoData.fullName,
        description: repoData.description,
        defaultBranch: repoData.defaultBranch,
        stars: repoData.stars,
        forks: repoData.forks,
        openIssues: repoData.openIssues,
      },
      create: {
        owner: repoData.owner,
        name: repoData.name,
        fullName: repoData.fullName,
        description: repoData.description,
        defaultBranch: repoData.defaultBranch,
        stars: repoData.stars,
        forks: repoData.forks,
        openIssues: repoData.openIssues,
      },
    });

    // Create sync job
    const syncJob = await prisma.syncJob.create({
      data: {
        repositoryId: repository.id,
        status: SyncJobStatus.PENDING,
        fromDate: from,
        toDate: to,
        branches: branches.length > 0 ? branches : [repository.defaultBranch],
        progress: {
          commitsFetched: 0,
          message: 'Job queued',
        },
      },
    });

    // Start sync in background
    this.performSync(syncJob.id, repository.id, options).catch(error => {
      logger.error({ error, jobId: syncJob.id }, 'Sync job failed');
    });

    return syncJob.id;
  }

  private async performSync(jobId: string, repositoryId: string, options: SyncOptions) {
    try {
      await prisma.syncJob.update({
        where: { id: jobId },
        data: {
          status: SyncJobStatus.RUNNING,
          progress: {
            commitsFetched: 0,
            message: 'Starting sync...',
          },
        },
      });

      const repository = await prisma.repository.findUnique({
        where: { id: repositoryId },
      });

      if (!repository) {
        throw new Error('Repository not found');
      }

      let commitsFetched = 0;
      const branches = options.branches || [repository.defaultBranch];

      for (const branch of branches) {
        logger.info({ branch, jobId }, 'Syncing branch');

        const listOptions: any = {
          sha: branch,
        };

        if (options.from) {
          listOptions.since = options.from.toISOString();
        }
        if (options.to) {
          listOptions.until = options.to.toISOString();
        }

        for await (const commitsPage of githubService.listCommits(
          options.owner,
          options.name,
          listOptions
        )) {
          for (const commit of commitsPage) {
            try {
              // Check if commit already exists
              const existing = await prisma.commit.findUnique({
                where: { sha: commit.sha },
              });

              if (existing) {
                logger.debug({ sha: commit.sha }, 'Commit already exists, skipping');
                continue;
              }

              // Get full commit details
              const commitDetails = await githubService.getCommit(
                options.owner,
                options.name,
                commit.sha
              );

              // Get or create author
              let author = await prisma.user.findUnique({
                where: { login: commitDetails.author.login },
              });

              if (!author) {
                author = await prisma.user.create({
                  data: {
                    login: commitDetails.author.login,
                    name: commitDetails.author.name,
                    email: commitDetails.author.email,
                    avatarUrl: commitDetails.author.avatarUrl,
                    type: commitDetails.author.type,
                  },
                });
              }

              // Create commit with files
              await prisma.commit.create({
                data: {
                  sha: commitDetails.sha,
                  repositoryId,
                  authorId: author.id,
                  message: commitDetails.message,
                  committedAt: commitDetails.committedAt,
                  additions: commitDetails.stats.additions,
                  deletions: commitDetails.stats.deletions,
                  changedFiles: commitDetails.files.length,
                  branch,
                  parentShas: commitDetails.parents,
                  files: {
                    create: commitDetails.files.map((file: any) => ({
                      filename: file.filename,
                      status: file.status,
                      additions: file.additions,
                      deletions: file.deletions,
                      changes: file.changes,
                      patch: file.patch,
                      previousFilename: file.previousFilename,
                    })),
                  },
                },
              });

              commitsFetched++;

              // Update progress every 10 commits
              if (commitsFetched % 10 === 0) {
                await prisma.syncJob.update({
                  where: { id: jobId },
                  data: {
                    progress: {
                      commitsFetched,
                      message: `Synced ${commitsFetched} commits`,
                    },
                  },
                });
              }
            } catch (error: any) {
              logger.error(
                { error: error.message, sha: commit.sha },
                'Error processing commit'
              );
            }
          }
        }
      }

      // Sync language snapshots
      await this.syncLanguageSnapshot(repositoryId, options.owner, options.name);

      // Detect refactorings if enabled
      if (process.env.ENABLE_REFACTORING_DETECTION === 'true') {
        await this.detectAndSaveRefactorings(jobId, repositoryId, options.owner, options.name);
      }

      // Calculate churn metrics
      logger.info({ repositoryId }, 'Calculating churn metrics...');
      await this.updateProgress(jobId, commitsFetched, 'Calculating code churn metrics...');
      
      try {
        await churnAnalyticsService.calculateChurnMetrics(
          repositoryId,
          options.from,
          options.to
        );
        logger.info({ repositoryId }, 'Churn metrics calculated');
      } catch (error: any) {
        logger.error({ error: error.message, repositoryId }, 'Failed to calculate churn metrics');
      }

      // Sync releases and tags
      logger.info({ repositoryId }, 'Syncing releases from GitHub...');
      await this.updateProgress(jobId, commitsFetched, 'Syncing releases and tags...');
      
      try {
        await releaseAnalyticsService.syncReleasesFromGithub(
          repositoryId,
          options.owner,
          options.name
        );
        logger.info({ repositoryId }, 'Releases synced');
      } catch (error: any) {
        logger.error({ error: error.message, repositoryId }, 'Failed to sync releases');
      }

      // Generate sample test data (for demonstration purposes)
      logger.info({ repositoryId }, 'Generating sample test data...');
      await this.updateProgress(jobId, commitsFetched, 'Generating quality metrics...');
      
      try {
        await testDataService.generateSampleTestData(repositoryId, 15);
        logger.info({ repositoryId }, 'Sample test data generated');
      } catch (error: any) {
        logger.error({ error: error.message, repositoryId }, 'Failed to generate test data');
      }

      // Update repository last synced time
      await prisma.repository.update({
        where: { id: repositoryId },
        data: { lastSyncedAt: new Date() },
      });

      await prisma.syncJob.update({
        where: { id: jobId },
        data: {
          status: SyncJobStatus.COMPLETED,
          completedAt: new Date(),
          progress: {
            commitsFetched,
            message: `Successfully synced ${commitsFetched} commits`,
          },
        },
      });

      logger.info({ jobId, commitsFetched }, 'Sync completed successfully');
    } catch (error: any) {
      logger.error({ error: error.message, jobId }, 'Sync job failed');

      await prisma.syncJob.update({
        where: { id: jobId },
        data: {
          status: SyncJobStatus.FAILED,
          completedAt: new Date(),
          error: error.message,
        },
      });
    }
  }

  private async syncLanguageSnapshot(repositoryId: string, owner: string, name: string) {
    try {
      const languages = await githubService.getLanguages(owner, name);
      const total = Object.values(languages).reduce((sum: number, bytes) => sum + (bytes as number), 0);

      const languageData = Object.entries(languages).map(([language, bytes]) => ({
        language,
        bytes: bytes as number,
        percentage: ((bytes as number) / total) * 100,
      }));

      await prisma.languageSnapshot.create({
        data: {
          repositoryId,
          timestamp: new Date(),
          interval: 'MONTHLY',
          languages: languageData,
        },
      });

      logger.info({ repositoryId }, 'Language snapshot created');
    } catch (error: any) {
      logger.error({ error: error.message, repositoryId }, 'Failed to create language snapshot');
    }
  }

  private async updateProgress(jobId: string, commitsFetched: number, message: string) {
    try {
      await prisma.syncJob.update({
        where: { id: jobId },
        data: {
          progress: {
            commitsFetched,
            message,
          },
        },
      });
    } catch (error) {
      // Ignore errors in progress update
    }
  }

  private async detectAndSaveRefactorings(
    jobId: string,
    repositoryId: string,
    owner: string,
    name: string
  ) {
    try {
      logger.info({ repositoryId, jobId }, 'Starting refactoring detection');

      // Update job progress
      await prisma.syncJob.update({
        where: { id: jobId },
        data: {
          progress: {
            message: 'Detecting refactorings...',
          },
        },
      });

      // Get all commits for this repository (limit to recent ones for performance)
      const commits = await prisma.commit.findMany({
        where: { repositoryId },
        orderBy: { committedAt: 'desc' },
        take: 100, // Process last 100 commits
        select: { sha: true, committedAt: true },
      });

      if (commits.length === 0) {
        logger.info({ repositoryId }, 'No commits found for refactoring detection');
        return;
      }

      const commitShas = commits.map(c => c.sha);

      // Detect refactorings using RefactoringMiner
      const results = await refactoringMinerService.detectRefactorings(
        owner,
        name,
        commitShas
      );

      logger.info({ count: results.length }, 'Refactorings detected');

      // Save refactorings to database
      let savedCount = 0;
      for (const result of results) {
        const commit = commits.find(c => c.sha === result.sha);
        if (!commit) continue;

        for (const refactoring of result.refactorings) {
          try {
            await prisma.refactoringEvent.create({
              data: {
                repositoryId,
                commitSha: result.sha,
                type: refactoring.type,
                description: refactoring.description,
                filePath: refactoring.filePath,
                category: refactoring.category || 'Other',
                detectedAt: commit.committedAt,
              },
            });
            savedCount++;
          } catch (error: any) {
            // Skip duplicates or other errors
            logger.debug({ error: error.message, sha: result.sha }, 'Failed to save refactoring');
          }
        }
      }

      logger.info(
        { repositoryId, jobId, savedCount },
        'Refactoring detection completed'
      );

      // Update job progress
      await prisma.syncJob.update({
        where: { id: jobId },
        data: {
          progress: {
            message: `Detected ${savedCount} refactorings`,
          },
        },
      });
    } catch (error: any) {
      logger.error(
        { error: error.message, repositoryId, jobId },
        'Refactoring detection failed'
      );
    }
  }

  async getSyncJob(jobId: string) {
    return prisma.syncJob.findUnique({
      where: { id: jobId },
      include: { repository: true },
    });
  }

  async getSyncJobs(repositoryId: string) {
    return prisma.syncJob.findMany({
      where: { repositoryId },
      orderBy: { startedAt: 'desc' },
      take: 20,
    });
  }
}

export const syncService = new SyncService();
