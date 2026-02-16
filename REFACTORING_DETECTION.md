# Refactoring Detection Integration

This project now integrates **RefactoringMiner**, an open-source tool for detecting refactorings in Git repositories.

## What is RefactoringMiner?

RefactoringMiner is a Java library/tool that automatically detects refactorings in commits. It can identify 40+ types of refactorings including:

- Extract Method
- Inline Method
- Move Method/Class
- Rename Method/Class/Variable
- Extract/Inline Variable
- Pull Up/Push Down Method
- Change Method Signature
- And many more...

## How It Works

1. **Docker Service**: RefactoringMiner runs in a separate Docker container with Java
2. **Automatic Detection**: When you sync a repository (if enabled), it automatically detects refactorings
3. **Database Storage**: Detected refactorings are saved to the database and can be viewed in the UI

## Setup

### 1. Build and Start the RefactoringMiner Container

```bash
docker compose up -d refactoring-miner
```

This will:
- Build the RefactoringMiner Docker image
- Download RefactoringMiner 3.0.9
- Start the container in the background

### 2. Enable Refactoring Detection

Refactoring detection is enabled by default. To disable it, set in your `.env`:

```env
ENABLE_REFACTORING_DETECTION=false
```

### 3. Sync a Repository

When you sync a repository, it will now:
1. Clone the repository into the RefactoringMiner container
2. Analyze the last 100 commits for refactorings
3. Store detected refactorings in the database

## Usage

### Automatic Detection (During Sync)

Simply sync any repository:

```graphql
mutation {
  syncRepository(input: {
    owner: "tj"
    name: "commander.js"
  }) {
    id
    status
  }
}
```

The refactorings will be automatically detected and saved.

### Query Refactorings

View detected refactorings:

```graphql
query {
  refactorings(
    repositoryId: "your-repo-id"
    limit: 50
  ) {
    id
    type
    description
    category
    filePath
    detectedAt
    commit {
      sha
      message
      author {
        login
        name
      }
    }
  }
}
```

### Filter by Category

```graphql
query {
  refactorings(
    repositoryId: "your-repo-id"
    category: "Extract"
    limit: 20
  ) {
    type
    description
    filePath
  }
}
```

## Refactoring Categories

Detected refactorings are grouped into categories:

- **Extract**: Extract Method, Extract Variable, Extract Class, etc.
- **Inline**: Inline Method, Inline Variable
- **Move**: Move Method, Move Class, Move Attribute
- **Rename**: Rename Method, Rename Class, Rename Variable, etc.
- **Pull Up**: Pull Up Method, Pull Up Attribute
- **Push Down**: Push Down Method, Push Down Attribute
- **Change**: Change Variable Type, Change Parameter Type, etc.
- **Other**: Other refactoring types

## Performance Considerations

- Refactoring detection only processes the **last 100 commits** by default
- Large repositories may take a few minutes to analyze
- The detection runs in the background and doesn't block the sync
- Detected refactorings are cached in the database

## Troubleshooting

### Container Not Starting

Check Docker logs:
```bash
docker logs github-analytics-refactoring-miner
```

### No Refactorings Detected

This is normal for:
- Small repositories
- Repositories with mostly new code (no refactoring history)
- Non-Java/Kotlin projects (RefactoringMiner works best with JVM languages)

RefactoringMiner supports multiple languages but is most accurate with Java/Kotlin code.

### Disable Refactoring Detection

If you encounter issues, you can disable it:

```env
ENABLE_REFACTORING_DETECTION=false
```

Then restart the API server:
```bash
cd apps/api
pnpm dev
```

## Architecture

```
┌─────────────────┐
│   API Server    │
│  (Node.js/TS)   │
└────────┬────────┘
         │
         ├──── Sync Repository
         │
         ├──── Clone to Container
         │
         ▼
┌─────────────────────────────┐
│  RefactoringMiner Container │
│       (Java + Git)          │
│                             │
│  - Clones repositories      │
│  - Analyzes commits         │
│  - Detects refactorings     │
└─────────────────────────────┘
         │
         ▼
    JSON Output
         │
         ▼
┌─────────────────┐
│   PostgreSQL    │
│   (Database)    │
└─────────────────┘
```

## Learn More

- [RefactoringMiner GitHub](https://github.com/tsantalis/RefactoringMiner)
- [Supported Refactoring Types](https://github.com/tsantalis/RefactoringMiner/wiki)
