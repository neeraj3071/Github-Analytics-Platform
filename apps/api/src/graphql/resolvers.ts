import { prisma } from '../utils/prisma';
import { syncService } from '../services/sync.service';
import { refactoringMinerService } from '../services/refactoring-miner.service';
import { churnAnalyticsService } from '../services/churn-analytics.service';
import { qualityAnalyticsService } from '../services/quality-analytics.service';
import { releaseAnalyticsService } from '../services/release-analytics.service';
import { GraphQLError } from 'graphql';
import { Loaders } from './loaders';

export const resolvers = {
  DateTime: {
    __parseValue(value: string) {
      return new Date(value);
    },
    __serialize(value: Date) {
      return value.toISOString();
    },
    __parseLiteral(ast: any) {
      if (ast.kind === 'StringValue') {
        return new Date(ast.value);
      }
      return null;
    },
  },

  JSON: {
    __parseValue(value: any) {
      return value;
    },
    __serialize(value: any) {
      return value;
    },
    __parseLiteral(ast: any) {
      return ast.value;
    },
  },

  Query: {
    repository: async (_: any, args: { owner: string; name: string }) => {
      return prisma.repository.findUnique({
        where: { owner_name: { owner: args.owner, name: args.name } },
      });
    },

    repositories: async () => {
      return prisma.repository.findMany({
        orderBy: { lastSyncedAt: 'desc' },
      });
    },

    commits: async (
      _: any,
      args: {
        repoId: string;
        from?: Date;
        to?: Date;
        author?: string;
        path?: string;
        limit?: number;
        after?: string;
      }
    ) => {
      const limit = Math.min(args.limit || 50, 100);
      const where: any = { repositoryId: args.repoId };

      if (args.from || args.to) {
        where.committedAt = {};
        if (args.from) where.committedAt.gte = args.from;
        if (args.to) where.committedAt.lte = args.to;
      }

      if (args.author) {
        const user = await prisma.user.findUnique({
          where: { login: args.author },
        });
        if (user) {
          where.authorId = user.id;
        }
      }

      if (args.path) {
        const commitsWithPath = await prisma.commitFile.findMany({
          where: { filename: { contains: args.path } },
          select: { commitId: true },
          distinct: ['commitId'],
        });
        where.id = { in: commitsWithPath.map((cf: any) => cf.commitId) };
      }

      // Cursor-based pagination
      const cursorWhere = args.after
        ? { ...where, id: { ...where.id, gt: args.after } }
        : where;

      const commits = await prisma.commit.findMany({
        where: cursorWhere,
        take: limit + 1,
        orderBy: { committedAt: 'desc' },
        include: { author: true },
      });

      const hasNextPage = commits.length > limit;
      const edges = commits.slice(0, limit).map((commit: any) => ({
        node: commit,
        cursor: commit.id,
      }));

      const totalCount = await prisma.commit.count({ where });

      return {
        edges,
        pageInfo: {
          hasNextPage,
          endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
        },
        totalCount,
      };
    },

    contributors: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date }
    ) => {
      const where: any = { repositoryId: args.repoId };

      if (args.from || args.to) {
        where.committedAt = {};
        if (args.from) where.committedAt.gte = args.from;
        if (args.to) where.committedAt.lte = args.to;
      }

      const commits = await prisma.commit.findMany({
        where,
        include: { author: true },
      });

      const contributorMap = new Map<string, any>();

      commits.forEach((commit: any) => {
        const userId = commit.authorId;
        if (!contributorMap.has(userId)) {
          contributorMap.set(userId, {
            user: commit.author,
            totalCommits: 0,
            totalAdditions: 0,
            totalDeletions: 0,
            totalChanges: 0,
            firstCommitDate: commit.committedAt,
            lastCommitDate: commit.committedAt,
          });
        }

        const stats = contributorMap.get(userId);
        stats.totalCommits++;
        stats.totalAdditions += commit.additions;
        stats.totalDeletions += commit.deletions;
        stats.totalChanges += commit.additions + commit.deletions;

        if (commit.committedAt < stats.firstCommitDate) {
          stats.firstCommitDate = commit.committedAt;
        }
        if (commit.committedAt > stats.lastCommitDate) {
          stats.lastCommitDate = commit.committedAt;
        }
      });

      return Array.from(contributorMap.values()).sort(
        (a, b) => b.totalCommits - a.totalCommits
      );
    },

    languageEvolution: async (
      _: any,
      args: { repoId: string; interval: string }
    ) => {
      return prisma.languageSnapshot.findMany({
        where: {
          repositoryId: args.repoId,
          interval: args.interval,
        },
        orderBy: { timestamp: 'asc' },
      });
    },

    refactorings: async (
      _: any,
      args: {
        repoId: string;
        from?: Date;
        to?: Date;
        types?: string[];
        category?: string;
      }
    ) => {
      const where: any = { repositoryId: args.repoId };

      if (args.types && args.types.length > 0) {
        where.refactoringType = { in: args.types };
      }

      if (args.category) {
        where.category = args.category;
      }

      // Filter by commit date if provided
      if (args.from || args.to) {
        const commitWhere: any = { repositoryId: args.repoId };
        if (args.from) commitWhere.committedAt = { gte: args.from };
        if (args.to) commitWhere.committedAt = { ...commitWhere.committedAt, lte: args.to };

        const commits = await prisma.commit.findMany({
          where: commitWhere,
          select: { sha: true },
        });

        where.commitSha = { in: commits.map((c: any) => c.sha) };
      }

      return prisma.refactoringEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });
    },

    repoSummary: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date }
    ) => {
      const where: any = { repositoryId: args.repoId };

      if (args.from || args.to) {
        where.committedAt = {};
        if (args.from) where.committedAt.gte = args.from;
        if (args.to) where.committedAt.lte = args.to;
      }

      const commits = await prisma.commit.findMany({
        where,
        include: { author: true },
      });

      const totalCommits = commits.length;
      const totalAdditions = commits.reduce((sum: number, c: any) => sum + c.additions, 0);
      const totalDeletions = commits.reduce((sum: number, c: any) => sum + c.deletions, 0);
      const totalChanges = totalAdditions + totalDeletions;

      // Top contributors
      const contributorMap = new Map<string, any>();
      commits.forEach((commit: any) => {
        const userId = commit.authorId;
        if (!contributorMap.has(userId)) {
          contributorMap.set(userId, {
            user: commit.author,
            totalCommits: 0,
            totalAdditions: 0,
            totalDeletions: 0,
            totalChanges: 0,
          });
        }
        const stats = contributorMap.get(userId);
        stats.totalCommits++;
        stats.totalAdditions += commit.additions;
        stats.totalDeletions += commit.deletions;
        stats.totalChanges += commit.additions + commit.deletions;
      });

      const topContributors = Array.from(contributorMap.values())
        .sort((a, b) => b.totalCommits - a.totalCommits)
        .slice(0, 10);

      // Top refactoring types
      const refactorings = await prisma.refactoringEvent.findMany({
        where: {
          repositoryId: args.repoId,
          commitSha: { in: commits.map((c: any) => c.sha) },
        },
      });

      const refactoringTypeMap = new Map<string, number>();
      refactorings.forEach((ref: any) => {
        refactoringTypeMap.set(
          ref.refactoringType,
          (refactoringTypeMap.get(ref.refactoringType) || 0) + 1
        );
      });

      const topRefactoringTypes = Array.from(refactoringTypeMap.entries())
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        totalCommits,
        totalAdditions,
        totalDeletions,
        totalChanges,
        topContributors,
        topRefactoringTypes,
        dateRange: {
          from: args.from,
          to: args.to,
        },
      };
    },

    syncJob: async (_: any, args: { jobId: string }) => {
      return syncService.getSyncJob(args.jobId);
    },

    syncJobs: async (_: any, args: { repoId: string }) => {
      return syncService.getSyncJobs(args.repoId);
    },

    churnHotspots: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date; limit?: number }
    ) => {
      return churnAnalyticsService.getChurnHotspots(
        args.repoId,
        args.from,
        args.to,
        args.limit
      );
    },

    fileChurnHistory: async (
      _: any,
      args: { repoId: string; filePath: string; from?: Date; to?: Date }
    ) => {
      return churnAnalyticsService.getFileChurnHistory(
        args.repoId,
        args.filePath,
        args.from,
        args.to
      );
    },

    qualityMetrics: async (_: any, args: { repoId: string }) => {
      return qualityAnalyticsService.getQualityMetrics(args.repoId);
    },

    testRuns: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date }
    ) => {
      const runs = await prisma.testRun.findMany({
        where: {
          repositoryId: args.repoId,
          ...(args.from || args.to
            ? {
                runAt: {
                  ...(args.from ? { gte: args.from } : {}),
                  ...(args.to ? { lte: args.to } : {}),
                },
              }
            : {}),
        },
        orderBy: { runAt: 'desc' },
      });

      return runs;
    },

    coverageHistory: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date }
    ) => {
      return qualityAnalyticsService.getCoverageHistory(
        args.repoId,
        args.from,
        args.to
      );
    },

    deploymentMetrics: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date }
    ) => {
      return releaseAnalyticsService.getDeploymentMetrics(
        args.repoId,
        args.from,
        args.to
      );
    },

    releases: async (
      _: any,
      args: { repoId: string; from?: Date; to?: Date }
    ) => {
      return releaseAnalyticsService.getReleases(args.repoId, args.from, args.to);
    },
  },

  Mutation: {
    syncRepository: async (
      _: any,
      args: {
        owner: string;
        name: string;
        from?: Date;
        to?: Date;
        branches?: string[];
      }
    ) => {
      const jobId = await syncService.startSync({
        owner: args.owner,
        name: args.name,
        from: args.from,
        to: args.to,
        branches: args.branches,
      });

      return syncService.getSyncJob(jobId);
    },

    importRefactorings: async (
      _: any,
      args: {
        repoId: string;
        source: { type: string; payload: any };
      }
    ) => {
      const { repoId, source } = args;
      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      try {
        const refactorings = source.payload.refactorings || [];

        for (const ref of refactorings) {
          try {
            // Check if already exists
            const existing = await prisma.refactoringEvent.findFirst({
              where: {
                repositoryId: repoId,
                commitSha: ref.commitSha,
                refactoringType: ref.type,
                filePath: ref.filePath,
              },
            });

            if (existing) {
              skipped++;
              continue;
            }

            await prisma.refactoringEvent.create({
              data: {
                repositoryId: repoId,
                commitSha: ref.commitSha,
                filePath: ref.filePath,
                refactoringType: ref.type,
                refactoringFamily: ref.family,
                category: ref.category,
                source: source.type,
                confidence: ref.confidence,
                notes: ref.notes,
                metadata: ref.metadata || {},
              },
            });

            imported++;
          } catch (error: any) {
            errors.push(`Failed to import refactoring: ${error.message}`);
          }
        }

        return {
          success: errors.length === 0,
          imported,
          skipped,
          errors,
        };
      } catch (error: any) {
        throw new GraphQLError(`Import failed: ${error.message}`);
      }
    },

    deleteRepositoryData: async (_: any, args: { repoId: string }) => {
      try {
        await prisma.repository.delete({
          where: { id: args.repoId },
        });
        return true;
      } catch (error) {
        return false;
      }
    },

    detectRefactoringsForCommit: async (
      _: any,
      args: { repositoryId: string; commitSha: string }
    ) => {
      try {
        // Get the repository to find the owner and name
        const repository = await prisma.repository.findUnique({
          where: { id: args.repositoryId },
        });

        if (!repository) {
          throw new GraphQLError('Repository not found');
        }

        // Detect refactorings for this specific commit
        const results = await refactoringMinerService.detectRefactorings(
          repository.owner,
          repository.name,
          [args.commitSha]
        );

        const refactorings = results.length > 0 ? results[0].refactorings : [];

        // Save detected refactorings to database
        for (const ref of refactorings) {
          try {
            await prisma.refactoringEvent.create({
              data: {
                repositoryId: args.repositoryId,
                commitSha: args.commitSha,
                refactoringType: ref.type,
                filePath: ref.filePath,
                category: ref.category || 'Other',
                source: 'TOOL_DETECTED',
              },
            });
          } catch (error) {
            // Skip duplicates
          }
        }

        return {
          success: true,
          commitSha: args.commitSha,
          refactorings: refactorings.map((ref: any) => ({
            id: `${args.commitSha}-${ref.type}-${ref.filePath}`,
            type: ref.type,
            description: ref.description,
            category: ref.category,
            filePath: ref.filePath,
          })),
          message: `Found ${refactorings.length} refactorings`,
        };
      } catch (error: any) {
        throw new GraphQLError(`Failed to detect refactorings: ${error.message}`);
      }
    },
  },

  // Field resolvers
  Commit: {
    repository: async (parent: any, _: any, context: { loaders: Loaders }) => {
      return context.loaders.repositoryLoader.load(parent.repositoryId);
    },
    author: async (parent: any, _: any, context: { loaders: Loaders }) => {
      return context.loaders.userLoader.load(parent.authorId);
    },
    files: async (parent: any, _: any, context: { loaders: Loaders }) => {
      return context.loaders.commitFilesLoader.load(parent.id);
    },
  },

  SyncJob: {
    repository: async (parent: any, _: any, context: { loaders: Loaders }) => {
      return context.loaders.repositoryLoader.load(parent.repositoryId);
    },
  },

  LanguageSnapshot: {
    languages: (parent: any) => {
      return parent.languages;
    },
  },
};
