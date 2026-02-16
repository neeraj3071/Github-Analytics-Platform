import { prisma } from '../utils/prisma';
import { githubService } from './github.service';
import { logger } from '../utils/logger';

export interface DeploymentMetrics {
  totalReleases: number;
  deploymentFrequency: number;
  averageLeadTime: number | null;
  changeFailureRate: number;
  successfulDeployments: number;
  failedDeployments: number;
  recentReleases: any[];
}

export class ReleaseAnalyticsService {
  async getDeploymentMetrics(
    repositoryId: string,
    from?: Date,
    to?: Date
  ): Promise<DeploymentMetrics> {
    const releases = await prisma.release.findMany({
      where: {
        repositoryId,
        publishedAt: {
          gte: from,
          lte: to,
        },
      },
      orderBy: { publishedAt: 'desc' },
    });

    const deployedReleases = releases.filter((r: any) => r.deployedAt);
    const successfulDeployments = deployedReleases.filter(
      (r: any) => r.deploymentStatus === 'success'
    ).length;
    const failedDeployments = deployedReleases.filter(
      (r: any) => r.deploymentStatus === 'failure'
    ).length;

    const changeFailureRate =
      deployedReleases.length > 0
        ? (failedDeployments / deployedReleases.length) * 100
        : 0;

    const windowDays =
      from && to
        ? Math.max(1, (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24))
        : 30;
    const deploymentFrequency = releases.length / windowDays;

    const averageLeadTime = await this.calculateAverageLeadTime(
      repositoryId,
      releases
    );

    return {
      totalReleases: releases.length,
      deploymentFrequency,
      averageLeadTime,
      changeFailureRate,
      successfulDeployments,
      failedDeployments,
      recentReleases: releases.slice(0, 10),
    };
  }

  async calculateAverageLeadTime(
    repositoryId: string,
    releases: any[]
  ): Promise<number | null> {
    if (releases.length === 0) return null;

    const leadTimes: number[] = [];

    for (const release of releases) {
      if (!release.publishedAt) continue;

      const firstCommit = await prisma.commit.findFirst({
        where: {
          repositoryId,
          committedAt: {
            lte: release.publishedAt,
          },
        },
        orderBy: { committedAt: 'desc' },
      });

      if (firstCommit) {
        const leadTime =
          release.publishedAt.getTime() - firstCommit.committedAt.getTime();
        leadTimes.push(leadTime);
      }
    }

    if (leadTimes.length === 0) return null;

    const avgLeadTimeMs =
      leadTimes.reduce((sum, time) => sum + time, 0) / leadTimes.length;
    return avgLeadTimeMs / (1000 * 60 * 60); // Convert to hours
  }

  async getReleases(
    repositoryId: string,
    from?: Date,
    to?: Date,
    limit: number = 20
  ) {
    return prisma.release.findMany({
      where: {
        repositoryId,
        publishedAt: {
          gte: from,
          lte: to,
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
    });
  }

  async syncReleasesFromGithub(repositoryId: string, owner: string, name: string) {
    try {
      logger.info({ repositoryId, owner, name }, 'Starting release sync from GitHub');

      let releaseCount = 0;
      let tagCount = 0;

      // Fetch releases from GitHub
      for await (const releasesPage of githubService.listReleases(owner, name)) {
        for (const release of releasesPage) {
          if (release.draft) continue; // Skip draft releases

          try {
            // Get commit details to find the actual commit date
            const commit = await prisma.commit.findUnique({
              where: { sha: release.commitSha },
              select: { committedAt: true },
            });

            await prisma.release.upsert({
              where: {
                repositoryId_tagName: {
                  repositoryId,
                  tagName: release.tagName,
                },
              },
              update: {
                name: release.name,
                publishedAt: release.publishedAt,
                notes: release.body,
              },
              create: {
                repositoryId,
                tagName: release.tagName,
                name: release.name,
                commitSha: release.commitSha,
                createdAt: release.createdAt,
                publishedAt: release.publishedAt,
                deployedAt: release.publishedAt, // Assume deployed when published
                deploymentStatus: 'success', // Assume successful for published releases
                environment: release.prerelease ? 'staging' : 'production',
                notes: release.body,
                changeCount: commit ? 1 : 0,
              },
            });

            releaseCount++;
          } catch (error: any) {
            logger.error(
              { error: error.message, tagName: release.tagName },
              'Error syncing release'
            );
          }
        }
      }

      // If no releases found, try fetching tags
      if (releaseCount === 0) {
        logger.info({ repositoryId }, 'No releases found, fetching tags instead');

        for await (const tagsPage of githubService.listTags(owner, name)) {
          for (const tag of tagsPage) {
            try {
              // Get commit details
              const commit = await prisma.commit.findUnique({
                where: { sha: tag.commitSha },
                select: { committedAt: true },
              });

              if (!commit) continue; // Skip tags for commits we don't have

              await prisma.release.upsert({
                where: {
                  repositoryId_tagName: {
                    repositoryId,
                    tagName: tag.name,
                  },
                },
                update: {},
                create: {
                  repositoryId,
                  tagName: tag.name,
                  name: tag.name,
                  commitSha: tag.commitSha,
                  createdAt: commit.committedAt,
                  publishedAt: commit.committedAt,
                  deployedAt: commit.committedAt,
                  deploymentStatus: 'success',
                  environment: 'production',
                  changeCount: 1,
                },
              });

              tagCount++;
            } catch (error: any) {
              logger.error(
                { error: error.message, tagName: tag.name },
                'Error syncing tag'
              );
            }
          }
        }
      }

      logger.info(
        { repositoryId, releaseCount, tagCount },
        'Release sync completed'
      );

      return { releaseCount, tagCount };
    } catch (error: any) {
      logger.error(
        { error: error.message, repositoryId },
        'Failed to sync releases from GitHub'
      );
      throw error;
    }
  }
}

export const releaseAnalyticsService = new ReleaseAnalyticsService();
