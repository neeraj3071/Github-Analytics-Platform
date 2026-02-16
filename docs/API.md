# API Documentation

## GraphQL Endpoint

```
POST http://localhost:4000/graphql
```

## Authentication

The API does not require authentication for queries. GitHub access is handled server-side using the configured token.

## Schema Overview

### Types

#### Repository
```graphql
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
```

#### Commit
```graphql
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
```

#### User
```graphql
type User {
  id: ID!
  login: String!
  name: String
  email: String
  avatarUrl: String
  type: String!
}
```

#### ContributorStats
```graphql
type ContributorStats {
  user: User!
  totalCommits: Int!
  totalAdditions: Int!
  totalDeletions: Int!
  totalChanges: Int!
  firstCommitDate: DateTime
  lastCommitDate: DateTime
}
```

#### RefactoringEvent
```graphql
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
```

### Queries

#### repository
Fetch a single repository by owner and name.

```graphql
query GetRepository($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    id
    fullName
    description
    stars
    forks
    lastSyncedAt
  }
}
```

**Variables:**
```json
{
  "owner": "facebook",
  "name": "react"
}
```

#### commits
Fetch commits with filtering and pagination.

```graphql
query GetCommits(
  $repoId: ID!
  $from: DateTime
  $to: DateTime
  $author: String
  $limit: Int
  $after: String
) {
  commits(
    repoId: $repoId
    from: $from
    to: $to
    author: $author
    limit: $limit
    after: $after
  ) {
    edges {
      node {
        sha
        message
        committedAt
        additions
        deletions
        author {
          login
          name
        }
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
```

**Variables:**
```json
{
  "repoId": "clxxx...",
  "from": "2024-01-01T00:00:00Z",
  "to": "2024-12-31T23:59:59Z",
  "limit": 50
}
```

#### contributors
Get contributor statistics for a repository.

```graphql
query GetContributors($repoId: ID!, $from: DateTime, $to: DateTime) {
  contributors(repoId: $repoId, from: $from, to: $to) {
    user {
      login
      name
      avatarUrl
    }
    totalCommits
    totalAdditions
    totalDeletions
    totalChanges
    firstCommitDate
    lastCommitDate
  }
}
```

#### languageEvolution
Get language distribution snapshots over time.

```graphql
query GetLanguageEvolution($repoId: ID!, $interval: LanguageInterval!) {
  languageEvolution(repoId: $repoId, interval: $interval) {
    timestamp
    interval
    languages {
      language
      bytes
      percentage
    }
  }
}
```

**Variables:**
```json
{
  "repoId": "clxxx...",
  "interval": "MONTHLY"
}
```

#### refactorings
Get refactoring events with filtering.

```graphql
query GetRefactorings(
  $repoId: ID!
  $from: DateTime
  $to: DateTime
  $types: [String!]
  $category: RefactoringCategory
) {
  refactorings(
    repoId: $repoId
    from: $from
    to: $to
    types: $types
    category: $category
  ) {
    commitSha
    filePath
    refactoringType
    refactoringFamily
    category
    source
    confidence
    notes
  }
}
```

#### repoSummary
Get aggregated repository statistics.

```graphql
query GetRepoSummary($repoId: ID!, $from: DateTime, $to: DateTime) {
  repoSummary(repoId: $repoId, from: $from, to: $to) {
    totalCommits
    totalAdditions
    totalDeletions
    totalChanges
    topContributors {
      user {
        login
        name
      }
      totalCommits
    }
    topRefactoringTypes {
      type
      count
    }
    dateRange {
      from
      to
    }
  }
}
```

### Mutations

#### syncRepository
Start a background sync job for a repository.

```graphql
mutation SyncRepository(
  $owner: String!
  $name: String!
  $from: DateTime
  $to: DateTime
  $branches: [String!]
) {
  syncRepository(
    owner: $owner
    name: $name
    from: $from
    to: $to
    branches: $branches
  ) {
    id
    status
    startedAt
    progress {
      commitsFetched
      totalCommits
      message
    }
  }
}
```

**Variables:**
```json
{
  "owner": "facebook",
  "name": "react",
  "from": "2024-01-01T00:00:00Z"
}
```

#### importRefactorings
Import refactoring data from external tools or manual labels.

```graphql
mutation ImportRefactorings($repoId: ID!, $source: RefactoringSourceInput!) {
  importRefactorings(repoId: $repoId, source: $source) {
    success
    imported
    skipped
    errors
  }
}
```

**Variables (RefactoringMiner):**
```json
{
  "repoId": "clxxx...",
  "source": {
    "type": "TOOL_DETECTED",
    "payload": {
      "refactorings": [
        {
          "commitSha": "abc123...",
          "type": "Extract Method",
          "family": "Extract",
          "category": "GENERAL_SE",
          "filePath": "src/utils/helper.ts",
          "confidence": 0.95
        }
      ]
    }
  }
}
```

**Variables (Manual Labels):**
```json
{
  "repoId": "clxxx...",
  "source": {
    "type": "MANUAL",
    "payload": {
      "refactorings": [
        {
          "commitSha": "def456...",
          "type": "Rename Variable",
          "category": "VR_SPECIFIC",
          "notes": "Verified by code review"
        }
      ]
    }
  }
}
```

#### deleteRepositoryData
Delete all data for a repository (dev convenience).

```graphql
mutation DeleteRepository($repoId: ID!) {
  deleteRepositoryData(repoId: $repoId)
}
```

## REST Export Endpoints

### Export Commits

```
GET /export/commits?repoId={id}&format={csv|xlsx}&from={date}&to={date}&author={username}
```

**Parameters:**
- `repoId` (required): Repository ID
- `format` (required): `csv` or `xlsx`
- `from` (optional): Start date (ISO 8601)
- `to` (optional): End date (ISO 8601)
- `author` (optional): Filter by author username

**Response:**
- Content-Type: `text/csv` or `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="commits-{timestamp}.{format}"`

### Export Contributors

```
GET /export/contributors?repoId={id}&format={csv|xlsx}&from={date}&to={date}
```

**Parameters:**
- `repoId` (required): Repository ID
- `format` (required): `csv` or `xlsx`
- `from` (optional): Start date (ISO 8601)
- `to` (optional): End date (ISO 8601)

### Export Refactorings

```
GET /export/refactorings?repoId={id}&format={csv|xlsx}&from={date}&to={date}&types={types}&category={category}
```

**Parameters:**
- `repoId` (required): Repository ID
- `format` (required): `csv` or `xlsx`
- `from` (optional): Start date (ISO 8601)
- `to` (optional): End date (ISO 8601)
- `types` (optional): Comma-separated refactoring types
- `category` (optional): `GENERAL_SE`, `VR_SPECIFIC`, or `NOT_REFACTORING`

### Export Language Snapshots

```
GET /export/language-snapshots?repoId={id}&format={csv|xlsx}&interval={interval}
```

**Parameters:**
- `repoId` (required): Repository ID
- `format` (required): `csv` or `xlsx`
- `interval` (required): `WEEKLY` or `MONTHLY`

## Health Check

```
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-06T12:00:00.000Z"
}
```

## Error Handling

GraphQL errors follow the standard format:

```json
{
  "errors": [
    {
      "message": "Repository not found",
      "locations": [{"line": 2, "column": 3}],
      "path": ["repository"]
    }
  ],
  "data": null
}
```

Common error codes:
- `UNAUTHENTICATED`: Missing or invalid authentication
- `FORBIDDEN`: Insufficient permissions
- `BAD_USER_INPUT`: Invalid input parameters
- `INTERNAL_SERVER_ERROR`: Server-side error

## Rate Limits

The API respects GitHub's rate limits:
- Authenticated: 5000 requests/hour
- The system throttles requests to ~4800/hour for safety

Rate limit status is logged server-side but not exposed to clients.

## Best Practices

1. **Use Cursor Pagination**: For large result sets, use cursor-based pagination
2. **Specify Date Ranges**: Filter by date to reduce query complexity
3. **Request Only Needed Fields**: GraphQL allows precise field selection
4. **Monitor Query Complexity**: Large queries may be rejected
5. **Cache Results**: Client-side caching reduces server load
