import { prisma } from '../utils/prisma';
import { logger } from '../utils/logger';

export interface QualityMetrics {
  coverageTrend: {
    current: any | null;
    previous: any | null;
    delta: number;
    trend: string;
  } | null;
  flakyTests: any[];
  recentTestRuns: any[];
  testPassRate: number;
  averageTestDuration: number | null;
}

export class QualityAnalyticsService {
  async getQualityMetrics(
    repositoryId: string,
    from?: Date,
    to?: Date
  ): Promise<QualityMetrics> {
    const [coverageTrend, flakyTests, recentTestRuns, testStats] = await Promise.all([
      this.getCoverageTrend(repositoryId, from, to),
      this.getFlakyTests(repositoryId, from, to),
      this.getRecentTestRuns(repositoryId, from, to, 10),
      this.getTestStatistics(repositoryId, from, to),
    ]);

    return {
      coverageTrend,
      flakyTests,
      recentTestRuns,
      testPassRate: testStats.passRate,
      averageTestDuration: testStats.avgDuration,
    };
  }

  async getCoverageTrend(repositoryId: string, from?: Date, to?: Date) {
    const snapshots = await prisma.coverageSnapshot.findMany({
      where: {
        repositoryId,
        timestamp: {
          gte: from,
          lte: to,
        },
      },
      orderBy: { timestamp: 'desc' },
      take: 2,
    });

    if (snapshots.length === 0) {
      return null;
    }

    const current = snapshots[0];
    const previous = snapshots[1] || null;
    const delta = previous
      ? current.lineCoverage - previous.lineCoverage
      : 0;

    return {
      current,
      previous,
      delta,
      trend: delta > 0 ? 'improving' : delta < 0 ? 'declining' : 'stable',
    };
  }

  async getFlakyTests(repositoryId: string, from?: Date, to?: Date) {
    const testCases = await prisma.testCase.findMany({
      where: {
        testRun: {
          repositoryId,
          runAt: {
            gte: from,
            lte: to,
          },
        },
        flakyCount: { gt: 0 },
      },
      orderBy: { flakyCount: 'desc' },
      take: 20,
    });

    return testCases;
  }

  async getRecentTestRuns(
    repositoryId: string,
    from?: Date,
    to?: Date,
    limit: number = 10
  ) {
    return prisma.testRun.findMany({
      where: {
        repositoryId,
        runAt: {
          gte: from,
          lte: to,
        },
      },
      orderBy: { runAt: 'desc' },
      take: limit,
    });
  }

  async getTestStatistics(repositoryId: string, from?: Date, to?: Date) {
    const testRuns = await prisma.testRun.findMany({
      where: {
        repositoryId,
        runAt: {
          gte: from,
          lte: to,
        },
      },
    });

    if (testRuns.length === 0) {
      return { passRate: 0, avgDuration: null };
    }

    const totalTests = testRuns.reduce((sum: number, run: any) => sum + run.totalTests, 0);
    const passedTests = testRuns.reduce((sum: number, run: any) => sum + run.passedTests, 0);
    const totalDuration = testRuns
      .filter((r: any) => r.duration)
      .reduce((sum: number, run: any) => sum + (run.duration || 0), 0);

    const passRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;
    const avgDuration =
      testRuns.filter((r: any) => r.duration).length > 0
        ? totalDuration / testRuns.filter((r: any) => r.duration).length
        : null;

    return { passRate, avgDuration };
  }

  async getCoverageHistory(repositoryId: string, from?: Date, to?: Date) {
    return prisma.coverageSnapshot.findMany({
      where: {
        repositoryId,
        timestamp: {
          gte: from,
          lte: to,
        },
      },
      orderBy: { timestamp: 'asc' },
    });
  }
}

export const qualityAnalyticsService = new QualityAnalyticsService();
