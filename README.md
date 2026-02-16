# GitHub Analytics Platform

A full-stack GitHub analytics platform with a GraphQL API and React dashboard. The system ingests data from GitHub REST API, stores it in PostgreSQL for fast analytics, and exposes flexible queries via GraphQL.

## 🚀 Features

### Core Analytics
- **Commits Analysis**: Filter by date range, author, and file path with pagination
- **Contributors Dashboard**: Detailed contributor statistics with visualizations
- **Refactorings**: Automatic refactoring detection using RefactoringMiner (40+ refactoring types)
- **Language Evolution**: Track programming language distribution over time
- **CSV/Excel Export**: Export all query results in CSV and XLSX formats

### Technical Features
- GraphQL API with Apollo Server
- DataLoader integration to prevent N+1 queries
- Rate-limited GitHub API access with caching
- **RefactoringMiner Integration**: Automatic detection of Extract Method, Rename, Move Class, and 40+ more refactoring types
- Background sync jobs with progress tracking
- Cursor-based pagination for large datasets
- Query depth and complexity limits

## 📋 Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- Docker and Docker Compose (for local development)
- GitHub Personal Access Token

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js + TypeScript
- **GraphQL**: Apollo Server
- **Database**: PostgreSQL with Prisma ORM
- **GitHub API**: Octokit
- **Refactoring Detection**: RefactoringMiner 3.0.9 (Docker-based)
- **Caching**: Redis (optional but recommended)
- **Rate Limiting**: Bottleneck

### Frontend
- **Framework**: React + TypeScript
- **Build Tool**: Vite
- **GraphQL Client**: Apollo Client
- **UI Library**: Material-UI (MUI)
- **Charts**: Recharts
- **Routing**: React Router

## 🚀 Quick Start

### 1. Clone and Install

```bash
cd "Smart GitHub Analytics Platform"
pnpm install
```

### 2. Set Up Environment

```bash
cp .env.example .env
```

Edit `.env` and add your GitHub token:

```env
GITHUB_TOKEN=your_github_personal_access_token_here
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/github_analytics?schema=public
REDIS_URL=redis://localhost:6379
PORT=4000
NODE_ENV=development
VITE_API_URL=http://localhost:4000/graphql
```

### 3. Start Infrastructure

```bash
docker compose up -d
```
:
- PostgreSQL (port 5434) 
- Redis (port 6379)
- RefactoringMiner (for automatic refactoring detection)
This starts PostgreSQL and Redis containers.

### 4. Set Up Database

```bash
pnpm db:push
```

This creates the database schema using Prisma.

### 5. Start Development Servers

```bash
pnpm dev
```

This starts both the API server (port 4000) and the web app (port 5173).

## 📁 Project Structure

```
github-graphql-analytics/
├── apps/
│   ├── api/                    # Backend GraphQL API
│   │   ├── prisma/
│   │   │   └── schema.prisma   # Database schema
│   │   └── src/
│   │       ├── graphql/        # GraphQL schema and resolvers
│   │       ├── services/       # Business logic
│   │       └── utils/          # Utilities
│   └── web/                    # Frontend React app
│       └── src/
│           ├── pages/          # React pages
│           ├── graphql/        # GraphQL queries
│           └── lib/            # Apollo client config
├── packages/
│   └── shared/                 # Shared types and utilities
├── docker-compose.yml          # Local dev infrastructure
└── package.json               # Root workspace config
```

## 🔧 Available Scripts

### Root Commands
```bash
pnpm dev              # Start both API and web in dev mode
pnpm build            # Build all packages
pnpm lint             # Lint all packages
pnpm format           # Format code with Prettier
pnpm test             # Run tests
```

### Database Commands
```bash
pnpm db:migrate       # Run migrations
pnpm db:push          # Push schema to database
pnpm db:studio        # Open Prisma Studio
```

## 📖 Usage Guide

### 1. Sync a Repository

Navigate to http://localhost:5173 and enter:
- **Owner**: e.g., `facebook`
- **Repository Name**: e.g., `react`
- **From Date** (optional): Start date for commits
- **To Date** (optional): End date for commits

Click "Sync Repository" to start the background sync job.

### 2. View Analytics

Once syncing is complete, explore:
- **Repository Overview**: Summary statistics and top contributors
- **Commits**: Paginated commit list with filters
- **Contributors**: Contributor rankings and charts
- **Language Evolution**: Programming language trends over time
- **Refactorings**: Refactoring events and comparisons

### 3. Export Data

On any analytics page, click "Export CSV" or "Export XLSX" to download data.

## 🔌 GraphQL API

### Endpoint
```
http://localhost:4000/graphql
```

### Example Queries

#### Get Repository
```graphql
query {
  repository(owner: "facebook", name: "react") {
    id
    fullName
    stars
    lastSyncedAt
  }
}
```

#### Get Commits
```graphql
query {
  commits(
    repoId: "clxxx..."
    from: "2024-01-01T00:00:00Z"
    to: "2024-12-31T23:59:59Z"
    limit: 50
  ) {
    edges {
      node {
        sha
        message
        author {
          login
          name
        }
        committedAt
        additions
        deletions
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
```

#### Get Contributors
```graphql
query {
  contributors(
    repoId: "clxxx..."
    from: "2024-01-01T00:00:00Z"
    to: "2024-12-31T23:59:59Z"
  ) {
    user {
      login
      name
    }
    totalCommits
    totalAdditions
    totalDeletions
  }
}
```

#### Sync Repository
```graphql
mutation {
  syncRepository(
    owner: "facebook"
    name: "react"
    from: "2024-01-01T00:00:00Z"
  ) {
    id
    status
    progress {
      commitsFetched
      message
    }
  }
}
```

## 📤 REST Export Endpoints

### Export Commits
```
GET /export/commits?repoId={id}&format=csv&from=2024-01-01&to=2024-12-31&author=username
```

### Export Contributors
```
GET /export/contributors?repoId={id}&format=xlsx&from=2024-01-01&to=2024-12-31
```

### Export Refactorings
```
GET /export/refactorings?repoId={id}&format=csv&category=GENERAL_SE
```

### Export Language Snapshots
```
GET /export/language-snapshots?repoId={id}&format=xlsx&interval=MONTHLY
```

## 🔒 Security & Performance

### Rate Limiting
- Configured for ~4800 requests/hour to GitHub API
- Automatic throttling with Bottleneck
- Response caching with Redis

### GraphQL Protection
- Query depth limit: 10 levels (configurable)
- Query complexity limit: 1000 (configurable)
- Introspection disabled in production

### Authentication
- GitHub token stored in backend environment only
- Never exposed to frontend

## 🧪 Testing

### Run Unit Tests
```bash
pnpm test
```

### Test GitHub Service (Mock)
```bash
cd apps/api
pnpm test src/services/__tests__/github.service.test.ts
```

## 🚢 Deployment

### Backend (Render/Railway/Fly.io)

1. Set environment variables:
   ```
   DATABASE_URL=<postgres_connection_string>
   REDIS_URL=<redis_connection_string>
   GITHUB_TOKEN=<your_token>
   NODE_ENV=production
   GRAPHQL_INTROSPECTION=false
   ```

2. Build and start:
   ```bash
   pnpm --filter api build
   pnpm --filter api start
   ```

### Frontend (Vercel/Netlify)

1. Set environment variable:
   ```
   VITE_API_URL=https://your-api-domain.com/graphql
   ```

2. Build:
   ```bash
   pnpm --filter web build
   ```

3. Deploy the `apps/web/dist` directory

## 🐛 Troubleshooting

### Database Connection Issues
```bash
# Check if PostgreSQL is running
docker ps

# Restart containers
docker compose restart postgres

# Check logs
docker logs github-analytics-postgres
```

### Prisma Issues
```bash
# Regenerate Prisma client
cd apps/api
pnpm prisma generate

# Reset database (WARNING: Deletes all data)
pnpm prisma migrate reset
```

### GitHub Rate Limit
Check your rate limit status:
```bash
curl -H "Authorization: token YOUR_TOKEN" https://api.github.com/rate_limit
```

## 📊 Performance Tips

1. **Use Redis**: Significantly improves performance by caching GitHub API responses
2. **Date Ranges**: Specify date ranges when syncing to avoid fetching all commits
3. **Pagination**: Use cursor-based pagination for large result sets
4. **DataLoader**: Already integrated to prevent N+1 queries

## 🔄 Refactoring Detection

### Automatic Detection with RefactoringMiner

Refactorings are **automatically detected** during repository sync using [RefactoringMiner](https://github.com/tsantalis/RefactoringMiner), an academic-grade tool for detecting 40+ refactoring types.

**Detected refactoring types include:**
- Extract Method, Extract Class, Extract Variable
- Inline Method, Inline Variable
- Move Method, Move Class, Move Attribute  
- Rename Method, Rename Class, Rename Variable, Rename Parameter
- Pull Up Method, Push Down Method
- Change Variable/Parameter/Return Type
- And 30+ more...

### How It Works

1. **During sync**, the last 100 commits are analyzed for refactorings
2. Detected refactorings are saved to the database
3. View them in the UI under "Refactorings" tab

### Query Detected Refactorings

```graphql
query {
  refactorings(
    repositoryId: "clxxx..."
    category: "Extract"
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

### Disable Automatic Detection

Set in `.env`:
```env
ENABLE_REFACTORING_DETECTION=false
```

### Manual Import (Optional)

You can still manually import refactorings if needed:
```graphql
mutation {
  importRefactorings(
    repoId: "clxxx..."
    source: {
      type: "TOOL_DETECTED"
      payload: {
        refactorings: [
          {
            commitSha: "abc123..."
            type: "Extract Method"
            family: "Extract"
            category: "GENERAL_SE"
            filePath: "src/example.ts"
            confidence: 0.95
          }
        ]
      }
    }
  ) {
    success
    imported
    skipped
    errors
  }
}
```

### Import Manual Labels
```graphql
mutation {
  importRefactorings(
    repoId: "clxxx..."
    source: {
      type: "MANUAL"
      payload: {
        refactorings: [
          {
            commitSha: "def456..."
            type: "Rename Method"
            category: "VR_SPECIFIC"
            notes: "Manually verified"
          }
        ]
      }
    }
  ) {
    success
    imported
    skipped
  }
}
```

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Run linting: `pnpm lint`
4. Run tests: `pnpm test`
5. Submit a pull request

## 📝 License

MIT License - feel free to use this project for your research or commercial purposes.

## 🙏 Acknowledgments

- GitHub API for providing comprehensive repository data
- Apollo GraphQL for excellent developer tools
- Prisma for type-safe database access
- The open-source community

## 📧 Support

For issues and questions:
1. Check existing GitHub issues
2. Review the troubleshooting section
3. Open a new issue with detailed information

---

Built with ❤️ for software engineering research and analytics
