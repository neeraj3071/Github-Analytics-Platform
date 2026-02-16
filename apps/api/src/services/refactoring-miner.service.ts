import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { logger } from '../utils/logger';

const execAsync = promisify(exec);

interface RefactoringResult {
  sha: string;
  refactorings: Array<{
    type: string;
    description: string;
    filePath?: string;
    category?: string;
  }>;
}

export class RefactoringMinerService {
  private reposDir = '/repos';
  private containerName = 'github-analytics-refactoring-miner';

  async detectRefactorings(
    owner: string,
    name: string,
    commitShas: string[]
  ): Promise<RefactoringResult[]> {
    try {
      const repoPath = path.join(this.reposDir, `${owner}-${name}`);
      const repoUrl = `https://github.com/${owner}/${name}.git`;

      // Check if running in Docker environment
      const isDocker = await this.isDockerAvailable();
      
      if (!isDocker) {
        logger.warn('RefactoringMiner Docker container not available, skipping refactoring detection');
        return [];
      }

      // Clone or update repository
      await this.ensureRepository(repoUrl, repoPath);

      const results: RefactoringResult[] = [];

      // Process commits in batches to avoid overwhelming the system
      const batchSize = 10;
      for (let i = 0; i < commitShas.length; i += batchSize) {
        const batch = commitShas.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(sha => this.detectRefactoringsForCommit(repoPath, sha))
        );
        results.push(...batchResults.filter(r => r !== null) as RefactoringResult[]);
      }

      logger.info({ owner, name, count: results.length }, 'Refactoring detection completed');
      return results;
    } catch (error: any) {
      logger.error({ error: error.message, owner, name }, 'Refactoring detection failed');
      return [];
    }
  }

  private async isDockerAvailable(): Promise<boolean> {
    try {
      await execAsync(`docker ps -q -f name=${this.containerName}`);
      return true;
    } catch {
      return false;
    }
  }

  private async ensureRepository(repoUrl: string, repoPath: string): Promise<void> {
    try {
      // Check if repo exists in container
      const { stdout } = await execAsync(
        `docker exec ${this.containerName} test -d ${repoPath}/.git && echo "exists" || echo "missing"`,
        { timeout: 5000 }
      );

      if (stdout.trim() === 'missing') {
        logger.info({ repoUrl, repoPath }, 'Cloning repository with shallow clone');
        // Use shallow clone to speed up for large repos
        await execAsync(
          `docker exec ${this.containerName} git clone --depth 100 ${repoUrl} ${repoPath}`,
          { timeout: 120000 } // 2 minute timeout
        );
        logger.info({ repoPath }, 'Repository cloned successfully');
      } else {
        logger.info({ repoPath }, 'Updating repository');
        await execAsync(
          `docker exec ${this.containerName} git -C ${repoPath} fetch --all`,
          { timeout: 60000 } // 1 minute timeout
        );
      }
    } catch (error: any) {
      logger.error({ error: error.message, repoUrl, repoPath }, 'Failed to ensure repository');
      throw error;
    }
  }

  private async detectRefactoringsForCommit(
    repoPath: string,
    sha: string
  ): Promise<RefactoringResult | null> {
    try {
      await this.ensureCommitAvailable(repoPath, sha);
      const outputFile = `/tmp/refactorings-${sha}.json`;
      
      // Run RefactoringMiner for a specific commit with JSON output
      await execAsync(
        `docker exec ${this.containerName} bash -c "cd ${repoPath} && RefactoringMiner -c . ${sha} -json ${outputFile}"`,
        { maxBuffer: 10 * 1024 * 1024, timeout: 30000 } // 30 second timeout
      );

      // Read the output file
      const { stdout } = await execAsync(
        `docker exec ${this.containerName} cat ${outputFile}`
      );

      // Clean up
      await execAsync(
        `docker exec ${this.containerName} rm -f ${outputFile}`
      ).catch(() => {}); // Ignore cleanup errors

      const refactorings = this.parseRefactoringMinerOutput(stdout);
      
      if (refactorings.length === 0) {
        return null;
      }

      return {
        sha,
        refactorings,
      };
    } catch (error: any) {
      // RefactoringMiner returns non-zero exit code when no refactorings found
      if (error.message.includes('No refactorings found')) {
        return null;
      }
      logger.error({ error: error.message, sha }, 'Failed to detect refactorings for commit');
      return null;
    }
  }

  private async ensureCommitAvailable(repoPath: string, sha: string): Promise<void> {
    try {
      await execAsync(
        `docker exec ${this.containerName} git -C ${repoPath} cat-file -e ${sha}^{commit}`,
        { timeout: 10000 }
      );
      return;
    } catch {
      // Commit not present in shallow clone, attempt to fetch it.
    }

    try {
      await execAsync(
        `docker exec ${this.containerName} git -C ${repoPath} fetch --depth 1000 origin ${sha}`,
        { timeout: 60000 }
      );
      await execAsync(
        `docker exec ${this.containerName} git -C ${repoPath} cat-file -e ${sha}^{commit}`,
        { timeout: 10000 }
      );
      return;
    } catch {
      // Fallback to full history if depth fetch didn't include the commit.
    }

    await execAsync(
      `docker exec ${this.containerName} git -C ${repoPath} fetch --unshallow`,
      { timeout: 120000 }
    );
  }

  private parseRefactoringMinerOutput(output: string): Array<{
    type: string;
    description: string;
    filePath?: string;
    category?: string;
  }> {
    const refactorings: Array<{
      type: string;
      description: string;
      filePath?: string;
      category?: string;
    }> = [];

    try {
      // RefactoringMiner outputs JSON file content (single JSON object)
      const trimmed = output.trim();
      if (trimmed.length > 0) {
        try {
          const data = JSON.parse(trimmed);
          if (data.refactorings && Array.isArray(data.refactorings)) {
            for (const ref of data.refactorings) {
              refactorings.push({
                type: ref.type || 'Unknown',
                description: ref.description || ref.type || 'No description',
                filePath: this.extractFilePath(ref),
                category: this.categorizeRefactoring(ref.type),
              });
            }
          } else if (data.commits && Array.isArray(data.commits)) {
            for (const commit of data.commits) {
              if (commit.refactorings && Array.isArray(commit.refactorings)) {
                for (const ref of commit.refactorings) {
                  refactorings.push({
                    type: ref.type || 'Unknown',
                    description: ref.description || ref.type || 'No description',
                    filePath: this.extractFilePath(ref),
                    category: this.categorizeRefactoring(ref.type),
                  });
                }
              }
            }
          }
          return refactorings;
        } catch {
          // Fall back to line-by-line parsing
        }
      }

      const lines = output.split('\n').filter(line => line.trim().length > 0);
      for (const line of lines) {
        try {
          const data = JSON.parse(line);

          if (data.refactorings && Array.isArray(data.refactorings)) {
            for (const ref of data.refactorings) {
              refactorings.push({
                type: ref.type || 'Unknown',
                description: ref.description || ref.type || 'No description',
                filePath: this.extractFilePath(ref),
                category: this.categorizeRefactoring(ref.type),
              });
            }
          } else if (data.commits && Array.isArray(data.commits)) {
            for (const commit of data.commits) {
              if (commit.refactorings && Array.isArray(commit.refactorings)) {
                for (const ref of commit.refactorings) {
                  refactorings.push({
                    type: ref.type || 'Unknown',
                    description: ref.description || ref.type || 'No description',
                    filePath: this.extractFilePath(ref),
                    category: this.categorizeRefactoring(ref.type),
                  });
                }
              }
            }
          }
        } catch {
          continue;
        }
      }
    } catch (error: any) {
      logger.error({ error: error.message }, 'Failed to parse RefactoringMiner output');
    }

    return refactorings;
  }

  private extractFilePath(refactoring: any): string | undefined {
    // Try different possible file path fields
    if (refactoring.leftSideLocation) {
      return refactoring.leftSideLocation[0]?.filePath;
    }
    if (refactoring.rightSideLocation) {
      return refactoring.rightSideLocation[0]?.filePath;
    }
    if (refactoring.filePath) {
      return refactoring.filePath;
    }
    return undefined;
  }

  private categorizeRefactoring(type: string): string {
    if (!type) return 'Other';

    const typeUpper = type.toUpperCase();
    
    if (typeUpper.includes('EXTRACT')) return 'Extract';
    if (typeUpper.includes('INLINE')) return 'Inline';
    if (typeUpper.includes('MOVE')) return 'Move';
    if (typeUpper.includes('RENAME')) return 'Rename';
    if (typeUpper.includes('PULL')) return 'Pull Up';
    if (typeUpper.includes('PUSH')) return 'Push Down';
    if (typeUpper.includes('CHANGE')) return 'Change';
    
    return 'Other';
  }

  async getRefactoringTypes(): Promise<string[]> {
    // Common refactoring types detected by RefactoringMiner
    return [
      'Extract Method',
      'Inline Method',
      'Move Method',
      'Move Class',
      'Rename Method',
      'Rename Class',
      'Rename Variable',
      'Extract Variable',
      'Inline Variable',
      'Extract Interface',
      'Extract Superclass',
      'Move and Rename Class',
      'Change Variable Type',
      'Change Parameter Type',
      'Change Return Type',
      'Pull Up Method',
      'Push Down Method',
      'Extract Class',
      'Move Attribute',
      'Rename Parameter',
    ];
  }
}

export const refactoringMinerService = new RefactoringMinerService();
