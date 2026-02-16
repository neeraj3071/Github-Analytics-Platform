import { prisma } from '../utils/prisma';
import { logger } from '../utils/logger';

export class TestDataService {
  /**
   * Generate sample test runs for a repository based on its commits
   * This simulates CI/CD test execution data
   */
  async generateSampleTestData(repositoryId: string, numberOfRuns: number = 10) {
    try {
      logger.info({ repositoryId, numberOfRuns }, 'Generating sample test data');

      // Get recent commits from the repository
      const commits = await prisma.commit.findMany({
        where: { repositoryId },
        orderBy: { committedAt: 'desc' },
        take: numberOfRuns,
      });

      if (commits.length === 0) {
        logger.warn({ repositoryId }, 'No commits found for test data generation');
        return { testRunsCreated: 0, coverageSnapshotsCreated: 0 };
      }

      let testRunsCreated = 0;
      let coverageSnapshotsCreated = 0;

      for (const commit of commits) {
        // Generate realistic test metrics (trending upward for pass rate)
        const totalTests = 50 + Math.floor(Math.random() * 100);
        const passRate = 0.85 + Math.random() * 0.14; // 85-99% pass rate
        const passedTests = Math.floor(totalTests * passRate);
        const failedTests = Math.floor((totalTests - passedTests) * 0.8);
        const skippedTests = totalTests - passedTests - failedTests;
        const duration = 30000 + Math.floor(Math.random() * 120000); // 30s to 2.5min

        // Create test run
        const testRun = await prisma.testRun.create({
          data: {
            repositoryId,
            commitSha: commit.sha,
            runAt: commit.committedAt,
            duration,
            totalTests,
            passedTests,
            failedTests,
            skippedTests,
            status: failedTests > 0 ? 'failure' : 'success',
            branch: commit.branch || 'main',
          },
        });

        testRunsCreated++;

        // Generate some test cases (including potential flaky tests)
        const testCases = [];
        for (let i = 0; i < Math.min(5, failedTests); i++) {
          const isFlaky = Math.random() > 0.7; // 30% chance of being flaky
          testCases.push({
            testRunId: testRun.id,
            name: `test_${['auth', 'api', 'database', 'integration', 'unit'][i % 5]}_${i}`,
            className: `TestSuite${Math.floor(i / 5) + 1}`,
            status: 'failed',
            duration: 100 + Math.floor(Math.random() * 5000),
            failureMessage: 'Assertion failed: expected true but got false',
            flakyCount: isFlaky ? Math.floor(Math.random() * 5) + 1 : 0,
          });
        }

        if (testCases.length > 0) {
          await prisma.testCase.createMany({
            data: testCases,
          });
        }

        // Generate coverage snapshot with gradual improvement
        const baseCoverage = 70 + Math.random() * 15; // 70-85%
        const variance = (Math.random() - 0.5) * 3; // ±1.5%
        const lineCoverage = Math.min(95, Math.max(65, baseCoverage + variance));
        const totalLines = 1000 + Math.floor(Math.random() * 4000);
        const coveredLines = Math.floor(totalLines * (lineCoverage / 100));

        await prisma.coverageSnapshot.create({
          data: {
            repositoryId,
            commitSha: commit.sha,
            timestamp: commit.committedAt,
            lineCoverage,
            branchCoverage: lineCoverage - 5 + Math.random() * 3,
            functionCoverage: lineCoverage + 2 + Math.random() * 3,
            totalLines,
            coveredLines,
          },
        });

        coverageSnapshotsCreated++;
      }

      logger.info(
        { repositoryId, testRunsCreated, coverageSnapshotsCreated },
        'Sample test data generated'
      );

      return { testRunsCreated, coverageSnapshotsCreated };
    } catch (error: any) {
      logger.error(
        { error: error.message, repositoryId },
        'Failed to generate sample test data'
      );
      throw error;
    }
  }
}

export const testDataService = new TestDataService();
