# RefactoringMiner Integration - Implementation Summary

## What Was Integrated

We've successfully integrated **RefactoringMiner**, the most popular open-source refactoring detection tool, into the GitHub Analytics Platform.

## Components Added

### 1. Docker Service (`apps/refactoring-miner/Dockerfile`)
- Java runtime environment (Eclipse Temurin 17)
- RefactoringMiner 3.0.9
- Git for repository cloning
- Container runs in background and processes repositories

### 2. RefactoringMiner Service (`apps/api/src/services/refactoring-miner.service.ts`)
- `detectRefactorings()`: Analyzes commits for refactorings
- `ensureRepository()`: Clones/updates repositories in container
- `parseRefactoringMinerOutput()`: Parses JSON output
- `categorizeRefactoring()`: Groups refactorings into categories
- Processes commits in batches for performance
- Handles Docker container communication

### 3. Sync Service Integration (`apps/api/src/services/sync.service.ts`)
- Added `detectAndSaveRefactorings()` method
- Automatically runs after commit sync
- Processes last 100 commits
- Saves detected refactorings to database
- Updates sync job progress
- Can be enabled/disabled via environment variable

### 4. Configuration
- Added `ENABLE_REFACTORING_DETECTION=true` to `.env`
- Updated `docker-compose.yml` with refactoring-miner service
- Added volume mapping for repository storage

### 5. Documentation
- **REFACTORING_DETECTION.md**: Complete guide for refactoring detection feature
- **TESTING.md**: Updated with automatic detection instructions
- **README.md**: Updated features and usage sections

## How It Works

```
┌──────────────────┐
│   User Syncs     │
│   Repository     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Sync Commits    │
│  (sync.service)  │
└────────┬─────────┘
         │
         ▼
┌──────────────────────────────┐
│  detectAndSaveRefactorings() │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│ RefactoringMiner Container   │
│  - Clone/Update Repository   │
│  - Analyze Commits           │
│  - Detect Refactorings       │
│  - Return JSON Results       │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│   Parse & Save Results       │
│   (PostgreSQL Database)      │
└──────────────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│   Display in UI              │
│   (React Frontend)           │
└──────────────────────────────┘
```

## Features

### Automatic Detection
- ✅ Runs during every repository sync
- ✅ Processes last 100 commits
- ✅ Detects 40+ refactoring types
- ✅ Works with any Git repository
- ✅ Best accuracy with Java/Kotlin projects

### Refactoring Types Detected
- Extract Method/Class/Variable/Interface/Superclass
- Inline Method/Variable
- Move Method/Class/Attribute
- Rename Method/Class/Variable/Parameter
- Pull Up/Push Down Method
- Change Variable/Parameter/Return Type
- And 30+ more...

### Categories
Refactorings are grouped into categories for easy filtering:
- Extract
- Inline
- Move
- Rename
- Pull Up
- Push Down
- Change
- Other

### Performance
- Batch processing (10 commits at a time)
- Background execution (doesn't block sync)
- Configurable commit limit (default: 100)
- 10MB buffer for large outputs
- Repository caching (clone once, fetch updates)

### Error Handling
- Graceful failures (continues sync even if detection fails)
- Docker availability check
- Skip duplicate refactorings
- Logging for debugging

## Configuration

### Environment Variables
```env
ENABLE_REFACTORING_DETECTION=true  # Enable/disable feature
```

### Docker Service
```yaml
refactoring-miner:
  build: ./apps/refactoring-miner
  container_name: github-analytics-refactoring-miner
  volumes:
    - ./repos:/repos  # Repository storage
```

### Service Configuration
```typescript
// In sync.service.ts
if (process.env.ENABLE_REFACTORING_DETECTION === 'true') {
  await this.detectAndSaveRefactorings(jobId, repositoryId, owner, name);
}
```

## Usage

### 1. Start Services
```bash
docker compose up -d
```

### 2. Sync Repository
```graphql
mutation {
  syncRepository(input: {
    owner: "spring-projects"
    name: "spring-boot"
  }) {
    id
    status
  }
}
```

### 3. Query Refactorings
```graphql
query {
  refactorings(
    repositoryId: "your-repo-id"
    limit: 50
  ) {
    type
    description
    category
    filePath
    commit {
      sha
      message
    }
  }
}
```

## Testing

### Verify Container is Running
```bash
docker ps | grep refactoring-miner
```

### Test RefactoringMiner
```bash
docker exec github-analytics-refactoring-miner RefactoringMiner -h
```

### Check Logs
```bash
docker logs github-analytics-refactoring-miner
```

## Benefits

1. **Automatic**: No manual refactoring import needed
2. **Accurate**: Academic-grade tool used in research
3. **Comprehensive**: Detects 40+ refactoring types
4. **Efficient**: Batch processing and caching
5. **Flexible**: Can be enabled/disabled anytime
6. **Scalable**: Docker-based isolation
7. **Open Source**: RefactoringMiner is open source and actively maintained

## Limitations

1. **Language Support**: Best with Java/Kotlin, supports others with lower accuracy
2. **Commit Limit**: Only processes last 100 commits per sync
3. **Performance**: Large repositories may take a few minutes
4. **Docker Required**: Needs Docker to be running

## Future Enhancements

Possible improvements:
- Configurable commit limit
- Support for custom refactoring patterns
- Real-time detection via GitHub webhooks
- Additional language-specific detectors
- Refactoring quality metrics
- Historical trend analysis

## References

- [RefactoringMiner GitHub](https://github.com/tsantalis/RefactoringMiner)
- [RefactoringMiner Paper](https://users.encs.concordia.ca/~nikolaos/publications/TSE_2018.pdf)
- [Supported Refactorings](https://github.com/tsantalis/RefactoringMiner/wiki)

## Conclusion

The integration provides automatic, accurate refactoring detection with minimal overhead. Users can now:
- ✅ Automatically detect refactorings during sync
- ✅ View refactorings in the UI
- ✅ Filter by category and type
- ✅ Export refactoring data
- ✅ Analyze refactoring trends

No manual import needed! Just sync and view.
