export const typeDefs = `
  scalar DateTime
  scalar JSON

  enum SyncJobStatus {
    PENDING
    RUNNING
    COMPLETED
    FAILED
  }

  enum RefactoringCategory {
    GENERAL_SE
    VR_SPECIFIC
    NOT_REFACTORING
  }

  enum RefactoringSource {
    TOOL_DETECTED
    MANUAL
  }

  enum LanguageInterval {
    WEEKLY
    MONTHLY
  }

  type Repository {
    id: ID!
    owner: String!
    name: String!
    fullName: String!
    description: String
    defaultBranch: String!
    stars: Int!
    forks: Int!
    openIssues: Int!
    createdAt: DateTime!
    updatedAt: DateTime!
    lastSyncedAt: DateTime
  }

  type SyncJob {
    id: ID!
    repositoryId: ID!
    repository: Repository!
    status: SyncJobStatus!
    startedAt: DateTime!
    completedAt: DateTime
    error: String
    progress: SyncProgress
    fromDate: DateTime
    toDate: DateTime
    branches: [String!]!
  }

  type SyncProgress {
    commitsFetched: Int!
    totalCommits: Int
    message: String
  }

  type User {
    id: ID!
    login: String!
    name: String
    email: String
    avatarUrl: String
    type: String!
  }

  type Commit {
    id: ID!
    sha: String!
    repositoryId: ID!
    repository: Repository!
    author: User!
    message: String!
    committedAt: DateTime!
    additions: Int!
    deletions: Int!
    changedFiles: Int!
    branch: String
    files: [CommitFile!]!
  }

  type CommitFile {
    id: ID!
    filename: String!
    status: String!
    additions: Int!
    deletions: Int!
    changes: Int!
    patch: String
    previousFilename: String
  }

  type CommitConnection {
    edges: [CommitEdge!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type CommitEdge {
    node: Commit!
    cursor: String!
  }

  type PageInfo {
    hasNextPage: Boolean!
    endCursor: String
  }

  type ContributorStats {
    user: User!
    totalCommits: Int!
    totalAdditions: Int!
    totalDeletions: Int!
    totalChanges: Int!
    firstCommitDate: DateTime
    lastCommitDate: DateTime
  }

  type LanguageSnapshot {
    id: ID!
    repositoryId: ID!
    timestamp: DateTime!
    interval: LanguageInterval!
    languages: [LanguageData!]!
  }

  type LanguageData {
    language: String!
    bytes: Int!
    percentage: Float!
  }

  type RefactoringEvent {
    id: ID!
    repositoryId: ID!
    commitSha: String!
    filePath: String
    refactoringType: String!
    refactoringFamily: String
    category: RefactoringCategory
    source: RefactoringSource!
    confidence: Float
    notes: String
    metadata: JSON
    createdAt: DateTime!
  }

  type RepoSummary {
    totalCommits: Int!
    totalAdditions: Int!
    totalDeletions: Int!
    totalChanges: Int!
    topContributors: [ContributorStats!]!
    topRefactoringTypes: [RefactoringTypeSummary!]!
    dateRange: DateRangeResult!
  }

  type RefactoringTypeSummary {
    type: String!
    count: Int!
  }

  type DateRangeResult {
    from: DateTime
    to: DateTime
  }

  input RefactoringSourceInput {
    type: String!
    payload: JSON!
  }

  type ImportResult {
    success: Boolean!
    imported: Int!
    skipped: Int!
    errors: [String!]!
  }

  type Query {
    # Repository queries
    repository(owner: String!, name: String!): Repository
    repositories: [Repository!]!

    # Commit queries
    commits(
      repoId: ID!
      from: DateTime
      to: DateTime
      author: String
      path: String
      limit: Int
      after: String
    ): CommitConnection!

    # Contributor queries
    contributors(repoId: ID!, from: DateTime, to: DateTime): [ContributorStats!]!

    # Language evolution
    languageEvolution(repoId: ID!, interval: LanguageInterval!): [LanguageSnapshot!]!

    # Refactoring queries
    refactorings(
      repoId: ID!
      from: DateTime
      to: DateTime
      types: [String!]
      category: RefactoringCategory
    ): [RefactoringEvent!]!

    # Summary
    repoSummary(repoId: ID!, from: DateTime, to: DateTime): RepoSummary!

    # Sync job status
    syncJob(jobId: ID!): SyncJob
    syncJobs(repoId: ID!): [SyncJob!]!

    # Code churn analytics
    churnHotspots(repoId: ID!, from: DateTime, to: DateTime, limit: Int): [ChurnHotspot!]!
    fileChurnHistory(repoId: ID!, filePath: String!, from: DateTime, to: DateTime): [FileChurnMetric!]!

    # Quality analytics
    qualityMetrics(repoId: ID!, from: DateTime, to: DateTime): QualityMetrics!
    testRuns(repoId: ID!, from: DateTime, to: DateTime, limit: Int): [TestRun!]!
    coverageHistory(repoId: ID!, from: DateTime, to: DateTime): [CoverageSnapshot!]!

    # Release analytics
    deploymentMetrics(repoId: ID!, from: DateTime, to: DateTime): DeploymentMetrics!
    releases(repoId: ID!, from: DateTime, to: DateTime, limit: Int): [Release!]!
  }

  type Mutation {
    syncRepository(
      owner: String!
      name: String!
      from: DateTime
      to: DateTime
      branches: [String!]
    ): SyncJob!

    detectRefactoringsForCommit(
      repositoryId: ID!
      commitSha: String!
    ): DetectRefactoringsResult!

    importRefactorings(
      repoId: ID!
      source: RefactoringSourceInput!
    ): ImportResult!

    deleteRepositoryData(repoId: ID!): Boolean!
  }

  type Refactoring {
    id: ID!
    type: String!
    description: String
    category: String
    filePath: String
    lineStart: Int
    lineEnd: Int
  }

  type DetectRefactoringsResult {
    success: Boolean!
    commitSha: String!
    refactorings: [Refactoring!]!
    message: String
  }

  type FileChurnMetric {
    id: ID!
    filePath: String!
    changeCount: Int!
    additions: Int!
    deletions: Int!
    uniqueAuthors: Int!
    windowStart: DateTime!
    windowEnd: DateTime!
  }

  type ChurnHotspot {
    filePath: String!
    totalChanges: Int!
    totalAdditions: Int!
    totalDeletions: Int!
    uniqueAuthors: Int!
    changeFrequency: Float!
    riskScore: Float!
  }

  type Release {
    id: ID!
    tagName: String!
    name: String
    commitSha: String!
    createdAt: DateTime!
    publishedAt: DateTime
    deployedAt: DateTime
    deploymentStatus: String
    environment: String
    changeCount: Int!
    notes: String
  }

  type DeploymentMetrics {
    totalReleases: Int!
    deploymentFrequency: Float!
    averageLeadTime: Float
    changeFailureRate: Float!
    successfulDeployments: Int!
    failedDeployments: Int!
    recentReleases: [Release!]!
  }

  type TestRun {
    id: ID!
    commitSha: String!
    runAt: DateTime!
    duration: Int
    totalTests: Int!
    passedTests: Int!
    failedTests: Int!
    skippedTests: Int!
    status: String!
    branch: String
  }

  type TestCase {
    id: ID!
    name: String!
    className: String
    status: String!
    duration: Int
    failureMessage: String
    flakyCount: Int!
  }

  type CoverageSnapshot {
    id: ID!
    commitSha: String!
    timestamp: DateTime!
    lineCoverage: Float!
    branchCoverage: Float
    functionCoverage: Float
    totalLines: Int!
    coveredLines: Int!
  }

  type CoverageTrend {
    current: CoverageSnapshot
    previous: CoverageSnapshot
    delta: Float!
    trend: String!
  }

  type QualityMetrics {
    coverageTrend: CoverageTrend
    flakyTests: [TestCase!]!
    recentTestRuns: [TestRun!]!
    testPassRate: Float!
    averageTestDuration: Float
  }
`;

