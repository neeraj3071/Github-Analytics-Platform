// Common enums
export enum SyncJobStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum RefactoringCategory {
  GENERAL_SE = 'GENERAL_SE',
  VR_SPECIFIC = 'VR_SPECIFIC',
  NOT_REFACTORING = 'NOT_REFACTORING',
}

export enum RefactoringSource {
  TOOL_DETECTED = 'TOOL_DETECTED',
  MANUAL = 'MANUAL',
}

export enum LanguageInterval {
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
}

// Common types
export interface SyncProgress {
  jobId: string;
  status: SyncJobStatus;
  progress: {
    commitsFetched: number;
    totalCommits?: number;
    message?: string;
  };
  startedAt: Date;
  completedAt?: Date;
  error?: string;
}

export interface DateRange {
  from?: Date | string;
  to?: Date | string;
}

export interface PaginationInput {
  limit?: number;
  after?: string;
}

export interface RepositoryInput {
  owner: string;
  name: string;
  from?: string;
  to?: string;
  branches?: string[];
}

// Export result types
export interface ExportFormat {
  csv: boolean;
  xlsx: boolean;
}

// Language snapshot
export interface LanguageData {
  language: string;
  bytes: number;
  percentage: number;
}
