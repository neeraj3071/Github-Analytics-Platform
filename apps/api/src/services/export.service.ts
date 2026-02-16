import ExcelJS from 'exceljs';
import { Parser } from 'json2csv';
import { prisma } from '../utils/prisma';

export class ExportService {
  async exportCommits(
    repoId: string,
    format: 'csv' | 'xlsx',
    filters?: {
      from?: Date;
      to?: Date;
      author?: string;
    }
  ): Promise<Buffer> {
    const where: any = { repositoryId: repoId };

    if (filters?.from || filters?.to) {
      where.committedAt = {};
      if (filters.from) where.committedAt.gte = filters.from;
      if (filters.to) where.committedAt.lte = filters.to;
    }

    if (filters?.author) {
      const user = await prisma.user.findUnique({
        where: { login: filters.author },
      });
      if (user) where.authorId = user.id;
    }

    const commits = await prisma.commit.findMany({
      where,
      include: { author: true },
      orderBy: { committedAt: 'desc' },
    });

    const data = commits.map((commit: any) => ({
      sha: commit.sha,
      author: commit.author.login,
      authorName: commit.author.name || '',
      message: commit.message.split('\n')[0],
      committedAt: commit.committedAt.toISOString(),
      additions: commit.additions,
      deletions: commit.deletions,
      changedFiles: commit.changedFiles,
      branch: commit.branch || '',
    }));

    if (format === 'csv') {
      return this.generateCSV(data);
    } else {
      return this.generateExcel(data, 'Commits', [
        'SHA',
        'Author',
        'Author Name',
        'Message',
        'Committed At',
        'Additions',
        'Deletions',
        'Changed Files',
        'Branch',
      ]);
    }
  }

  async exportContributors(
    repoId: string,
    format: 'csv' | 'xlsx',
    filters?: {
      from?: Date;
      to?: Date;
    }
  ): Promise<Buffer> {
    const where: any = { repositoryId: repoId };

    if (filters?.from || filters?.to) {
      where.committedAt = {};
      if (filters.from) where.committedAt.gte = filters.from;
      if (filters.to) where.committedAt.lte = filters.to;
    }

    const commits = await prisma.commit.findMany({
      where,
      include: { author: true },
    });

    const contributorMap = new Map<string, any>();

    commits.forEach((commit: any) => {
      const login = commit.author.login;
      if (!contributorMap.has(login)) {
        contributorMap.set(login, {
          login,
          name: commit.author.name || '',
          email: commit.author.email || '',
          totalCommits: 0,
          totalAdditions: 0,
          totalDeletions: 0,
          totalChanges: 0,
          firstCommit: commit.committedAt.toISOString(),
          lastCommit: commit.committedAt.toISOString(),
        });
      }

      const stats = contributorMap.get(login);
      stats.totalCommits++;
      stats.totalAdditions += commit.additions;
      stats.totalDeletions += commit.deletions;
      stats.totalChanges += commit.additions + commit.deletions;

      if (commit.committedAt < new Date(stats.firstCommit)) {
        stats.firstCommit = commit.committedAt.toISOString();
      }
      if (commit.committedAt > new Date(stats.lastCommit)) {
        stats.lastCommit = commit.committedAt.toISOString();
      }
    });

    const data = Array.from(contributorMap.values()).sort(
      (a, b) => b.totalCommits - a.totalCommits
    );

    if (format === 'csv') {
      return this.generateCSV(data);
    } else {
      return this.generateExcel(data, 'Contributors', [
        'Login',
        'Name',
        'Email',
        'Total Commits',
        'Total Additions',
        'Total Deletions',
        'Total Changes',
        'First Commit',
        'Last Commit',
      ]);
    }
  }

  async exportRefactorings(
    repoId: string,
    format: 'csv' | 'xlsx',
    filters?: {
      from?: Date;
      to?: Date;
      types?: string[];
      category?: string;
    }
  ): Promise<Buffer> {
    const where: any = { repositoryId: repoId };

    if (filters?.types) {
      where.refactoringType = { in: filters.types };
    }

    if (filters?.category) {
      where.category = filters.category;
    }

    const refactorings = await prisma.refactoringEvent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const data = refactorings.map((ref: any) => ({
      commitSha: ref.commitSha,
      filePath: ref.filePath || '',
      refactoringType: ref.refactoringType,
      refactoringFamily: ref.refactoringFamily || '',
      category: ref.category || '',
      source: ref.source,
      confidence: ref.confidence || '',
      notes: ref.notes || '',
      createdAt: ref.createdAt.toISOString(),
    }));

    if (format === 'csv') {
      return this.generateCSV(data);
    } else {
      return this.generateExcel(data, 'Refactorings', [
        'Commit SHA',
        'File Path',
        'Refactoring Type',
        'Refactoring Family',
        'Category',
        'Source',
        'Confidence',
        'Notes',
        'Created At',
      ]);
    }
  }

  async exportLanguageSnapshots(
    repoId: string,
    format: 'csv' | 'xlsx',
    interval: string
  ): Promise<Buffer> {
    const snapshots = await prisma.languageSnapshot.findMany({
      where: { repositoryId: repoId, interval },
      orderBy: { timestamp: 'asc' },
    });

    const data = snapshots.flatMap((snapshot: any) => {
      const languages = snapshot.languages as any[];
      return languages.map((lang: any) => ({
        timestamp: snapshot.timestamp.toISOString(),
        interval: snapshot.interval,
        language: lang.language,
        bytes: lang.bytes,
        percentage: lang.percentage.toFixed(2),
      }));
    });

    if (format === 'csv') {
      return this.generateCSV(data);
    } else {
      return this.generateExcel(data, 'Language Snapshots', [
        'Timestamp',
        'Interval',
        'Language',
        'Bytes',
        'Percentage',
      ]);
    }
  }

  private generateCSV(data: any[]): Buffer {
    const parser = new Parser();
    const csv = parser.parse(data);
    return Buffer.from(csv, 'utf-8');
  }

  private async generateExcel(
    data: any[],
    sheetName: string,
    headers: string[]
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheetName);

    // Add headers
    worksheet.addRow(headers);

    // Style headers
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' },
    };

    // Freeze header row
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];

    // Add data
    data.forEach(item => {
      worksheet.addRow(Object.values(item));
    });

    // Auto-size columns
    worksheet.columns.forEach((column: any, index: number) => {
      let maxLength = headers[index].length;
      column.eachCell?.({ includeEmpty: false }, (cell: any) => {
        const cellValue = cell.value?.toString() || '';
        maxLength = Math.max(maxLength, cellValue.length);
      });
      column.width = Math.min(maxLength + 2, 50);
    });

    return (await workbook.xlsx.writeBuffer()) as any;
  }
}

export const exportService = new ExportService();
