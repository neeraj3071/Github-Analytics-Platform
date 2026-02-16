# Testing the Application

## Language Evolution

The Language Evolution feature shows how programming languages change over time in a repository. 

**Important**: After the first sync, you'll only see **one data point**. To see the evolution chart:

1. **Option 1**: Wait and sync again later (the chart will show changes over time)
2. **Option 2**: Generate historical snapshots (see below)

### Generate Historical Language Snapshots

Run this in the GraphQL playground (http://localhost:4000/graphql):

```graphql
mutation {
  # Add more language snapshots with different timestamps
  # This simulates historical data
}
```

## Refactorings

**NEW: Refactorings are now automatically detected during sync using RefactoringMiner!**

### Automatic Detection

When you sync a repository, the system will:
- Automatically detect refactorings in the last 100 commits
- Save them to the database
- Make them available in the UI

This works best with **Java/Kotlin repositories** but supports other languages too.

### Verify RefactoringMiner is Running

```bash
docker ps | grep refactoring-miner
```

You should see: `github-analytics-refactoring-miner`

### View Detected Refactorings

After syncing a repository, query the refactorings:

```graphql
query {
  refactorings(
    repositoryId: "your-repo-id"
    limit: 20
  ) {
    type
    description
    category
    filePath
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

### Manual Import (Optional Fallback)

If automatic detection is disabled or you want to add custom refactorings:

```graphql
mutation ImportRefactorings($input: ImportRefactoringsInput!) {
  importRefactorings(input: $input) {
    success
    count
  }
}
```

**Variables:**
```json
{
  "input": {
    "repoId": "YOUR_REPO_ID",
    "refactorings": [
      {
        "commitSha": "COMMIT_SHA",
        "filePath": "src/index.ts",
        "refactoringType": "Extract Method",
        "refactoringFamily": "Extract",
        "category": "Method",
        "source": "MANUAL",
        "description": "Extracted authentication logic"
      }
    ]
  }
}
```

## Quick Test Data

To quickly test with the `tj/commander.js` repository you synced:

1. Go to http://localhost:4000/graphql
2. Run this query to get the repository ID and a commit SHA:

```graphql
query {
  repository(owner: "tj", name: "commander.js") {
    id
  }
  commits(repoId: "YOUR_REPO_ID", limit: 5) {
    edges {
      node {
        sha
        message
      }
    }
  }
}
```

3. Then use those values in the importRefactorings mutation above

---

**Note**: For production use, you would integrate with refactoring detection tools like RefactoringMiner.
