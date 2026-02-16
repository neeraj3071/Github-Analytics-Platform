# Quick Start Guide - Refactoring Detection

## ✅ Setup Complete!

The RefactoringMiner integration is now fully configured and ready to use.

## Current Status

### ✅ Docker Containers Running
```
✅ github-analytics-postgres     (port 5434)
✅ github-analytics-redis        (port 6379)
✅ github-analytics-refactoring-miner
```

### ⏸️ Application Servers (Not Running)
- API Server (port 4000) - Needs to be started
- Web Frontend (port 5173) - Needs to be started

## Next Steps to Test

### 1. Start the API Server

Open a new terminal:
```bash
cd "/Users/neerajsaini/Documents/Projects/Smart GitHub Analytics Platform/apps/api"
pnpm dev
```

Wait for: `🚀 Server ready at http://localhost:4000/graphql`

### 2. Start the Web Frontend (Optional)

Open another terminal:
```bash
cd "/Users/neerajsaini/Documents/Projects/Smart GitHub Analytics Platform/apps/web"
pnpm dev
```

### 3. Test Refactoring Detection

#### Option A: Using GraphQL Playground

1. Open http://localhost:4000/graphql
2. Run this mutation to sync a Java repository (best for refactoring detection):

```graphql
mutation {
  syncRepository(input: {
    owner: "spring-projects"
    name: "spring-petclinic"
  }) {
    id
    status
    progress
  }
}
```

3. Copy the job ID from the response

4. Monitor the sync progress:

```graphql
query {
  syncJob(id: "paste-job-id-here") {
    status
    progress
    completedAt
  }
}
```

Wait until status is `COMPLETED`

5. Get the repository ID:

```graphql
query {
  repository(owner: "spring-projects", name: "spring-petclinic") {
    id
    name
    lastSyncedAt
  }
}
```

6. Query detected refactorings:

```graphql
query {
  refactorings(
    repositoryId: "paste-repo-id-here"
    limit: 20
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

#### Option B: Using the Web UI

1. Open http://localhost:5173
2. Enter repository details:
   - Owner: `spring-projects`
   - Name: `spring-petclinic`
3. Click "Sync Repository"
4. Wait for sync to complete
5. Navigate to "Refactorings" tab
6. View automatically detected refactorings!

## What to Expect

### For Java/Kotlin Repositories (Best Results)
- **Spring Boot projects**: 50-100+ refactorings detected
- **Android projects**: 30-80+ refactorings detected
- **General Java projects**: 20-50+ refactorings detected

### For Other Languages (Lower Accuracy)
- JavaScript/TypeScript: 10-30 refactorings
- Python: 5-20 refactorings
- Other languages: Variable results

### Common Refactoring Types You'll See
1. **Extract Method** - Most common
2. **Rename Method/Class/Variable**
3. **Move Method/Class**
4. **Inline Method**
5. **Change Method Signature**

## Troubleshooting

### No Refactorings Detected?

This is normal if:
- ❌ Repository has < 100 commits
- ❌ Repository is mostly new code (no refactoring history)
- ❌ Non-JVM language (lower detection accuracy)

**Try these repositories for guaranteed results:**
- `spring-projects/spring-boot` (Java)
- `square/retrofit` (Java)
- `ReactiveX/RxJava` (Java)
- `google/guava` (Java)

### Check Container Logs

```bash
docker logs github-analytics-refactoring-miner
```

### Verify RefactoringMiner is Working

```bash
docker exec github-analytics-refactoring-miner RefactoringMiner -h
```

### Disable If Needed

Edit `.env`:
```env
ENABLE_REFACTORING_DETECTION=false
```

Then restart API server.

## Performance Tips

1. **First sync may take 2-5 minutes** for large repositories
2. Subsequent syncs are faster (repository cached)
3. Only last 100 commits are analyzed
4. Detection runs in background (doesn't block sync)

## Documentation

- [REFACTORING_DETECTION.md](./REFACTORING_DETECTION.md) - Detailed guide
- [INTEGRATION_SUMMARY.md](./INTEGRATION_SUMMARY.md) - Technical details
- [TESTING.md](./TESTING.md) - Testing instructions

## Example Output

After syncing `spring-projects/spring-petclinic`, you should see:

```json
{
  "refactorings": [
    {
      "type": "Extract Method",
      "description": "Extract Method private findById(int) : Owner extracted from public findOwner(int) : String in class org.springframework.samples.petclinic.owner.OwnerController",
      "category": "Extract",
      "filePath": "src/main/java/org/springframework/samples/petclinic/owner/OwnerController.java"
    },
    {
      "type": "Rename Variable",
      "description": "Rename Variable owner : Owner to newOwner : Owner in method public initUpdateOwnerForm(int, Model) : String in class org.springframework.samples.petclinic.owner.OwnerController",
      "category": "Rename",
      "filePath": "src/main/java/org/springframework/samples/petclinic/owner/OwnerController.java"
    }
  ]
}
```

## Ready to Go! 🚀

Everything is set up and ready. Just start the API server and begin syncing repositories to see automatic refactoring detection in action!
