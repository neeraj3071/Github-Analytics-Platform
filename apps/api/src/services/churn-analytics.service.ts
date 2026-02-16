import { prisma } from '../utils/prisma';
import { logger } from '../utils/logger';

export interface ChurnHotspot {
  filePath: string;
  totalChanges: number;
  totalAdditions: number;
  totalDeletions: number;
  uniqueAuthors: number;
  changeFrequency: number;
  riskScore: number;
}

export class ChurnAnalyticsService {
  async calculateChurnMetrics(
    repositoryId: string,
    from?: Date,
    to?: Date
  ): Promise<void> {
    const commits = await prisma.commit.findMany({
      where: {
        repositoryId,
        committedAt: {
          gte: from,
          lte: to,
        },
      },
      include: {
        files: true,
        author: true,
      },
      orderBy: { committedAt: 'asc' },
    });

    const fileStats = new Map<string, {
      changes: number;
      additions: number;
      deletions: number;
      authors: Set<string>;
    }>();

    for (const commit of commits) {
      for (const file of commit.files) {
        if (!fileStats.has(file.filename)) {
          fileStats.set(file.filename, {
            changes: 0,
            additions: 0,
            deletions: 0,
            authors: new Set(),
          });
        }

        const stats = fileStats.get(file.filename)!;
        stats.changes++;
        stats.additions += file.additions;
        stats.deletions += file.deletions;
        stats.authors.add(commit.author.login);
      }
    }

    const windowStart = from || (commits[0]?.committedAt || new Date());
    const windowEnd = to || new Date();

    for (const [filePath, stats] of fileStats) {
      await prisma.fileChurnMetric.upsert({
        where: {
          repositoryId_filePath_windowStart: {
            repositoryId,
            filePath,
            windowStart,
          },
        },
        update: {
          windowEnd,
          changeCount: stats.changes,
          additions: stats.additions,
          deletions: stats.deletions,
          uniqueAuthors: stats.authors.size,
        },
        create: {
          repositoryId,
          filePath,
          windowStart,
          windowEnd,
          changeCount: stats.changes,
          additions: stats.additions,
          deletions: stats.deletions,
          uniqueAuthors: stats.authors.size,
        },
      });
    }

    logger.info({ repositoryId, filesProcessed: fileStats.size }, 'Churn metrics calculated');
  }

  async getChurnHotspots(
    repositoryId: string,
    from?: Date,
    to?: Date,
    limit: number = 20
  ): Promise<ChurnHotspot[]> {
    const metrics = await prisma.fileChurnMetric.findMany({
      where: {
        repositoryId,
        windowStart: { gte: from },
        windowEnd: { lte: to },
      },
      orderBy: { changeCount: 'desc' },
      take: limit,
    });

    const windowDays = to && from
      ? Math.max(1, (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24))
      : 30;

    return metrics.map((m: any) => {
      const changeFrequency = m.changeCount / windowDays;
      const churnMagnitude = m.additions + m.deletions;
      const authorComplexity = Math.log(m.uniqueAuthors + 1);
      
      const riskScore = (changeFrequency * 10 + churnMagnitude / 100 + authorComplexity * 5) / 3;

      return {
        filePath: m.filePath,
        totalChanges: m.changeCount,
        totalAdditions: m.additions,
        totalDeletions: m.deletions,
        uniqueAuthors: m.uniqueAuthors,
        changeFrequency,
        riskScore: Math.min(100, riskScore),
      };
    });
  }

  async getFileChurnHistory(
    repositoryId: string,
    filePath: string,
    from?: Date,
    to?: Date
  ) {
    return prisma.fileChurnMetric.findMany({
      where: {
        repositoryId,
        filePath,
        windowStart: { gte: from },
        windowEnd: { lte: to },
      },
      orderBy: { windowStart: 'asc' },
    });
  }
}

export const churnAnalyticsService = new ChurnAnalyticsService();
