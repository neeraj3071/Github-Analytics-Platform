# Contributing to GitHub Analytics Platform

Thank you for your interest in contributing! This document provides guidelines and information for contributors.

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- pnpm >= 8.0.0
- Docker and Docker Compose
- Git
- GitHub Personal Access Token

### Development Setup

1. **Fork and Clone**
   ```bash
   git clone https://github.com/your-username/github-graphql-analytics.git
   cd github-graphql-analytics
   ```

2. **Install Dependencies**
   ```bash
   pnpm install
   ```

3. **Set Up Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your GitHub token
   ```

4. **Start Infrastructure**
   ```bash
   docker compose up -d
   ```

5. **Initialize Database**
   ```bash
   pnpm db:push
   ```

6. **Start Development**
   ```bash
   pnpm dev
   ```

## Project Structure

```
github-graphql-analytics/
├── apps/
│   ├── api/              # Backend GraphQL API
│   │   ├── prisma/       # Database schema
│   │   └── src/
│   │       ├── graphql/  # Schema, resolvers, loaders
│   │       ├── services/ # Business logic
│   │       └── utils/    # Utilities
│   └── web/              # Frontend React app
│       └── src/
│           ├── pages/    # React pages/routes
│           ├── graphql/  # GraphQL queries
│           └── lib/      # Utilities
├── packages/
│   └── shared/           # Shared types
└── docs/                 # Documentation
```

## Development Workflow

### Branching Strategy

- `main` - Production-ready code
- `develop` - Development branch
- `feature/*` - New features
- `fix/*` - Bug fixes
- `docs/*` - Documentation updates

### Making Changes

1. **Create a Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Write code following the style guide
   - Add tests for new functionality
   - Update documentation as needed

3. **Test Your Changes**
   ```bash
   pnpm lint
   pnpm format:check
   pnpm test
   ```

4. **Commit**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   ```

   Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` - New feature
   - `fix:` - Bug fix
   - `docs:` - Documentation changes
   - `style:` - Code style changes
   - `refactor:` - Code refactoring
   - `test:` - Test additions/changes
   - `chore:` - Build process or tooling changes

5. **Push and Create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

## Code Style

### TypeScript

- Use TypeScript for all code
- Enable strict mode
- Define proper types, avoid `any`
- Use interfaces for object shapes

Example:
```typescript
interface User {
  id: string;
  login: string;
  name?: string;
}

function getUser(id: string): Promise<User> {
  // Implementation
}
```

### Naming Conventions

- **Files**: `kebab-case.ts`
- **Components**: `PascalCase.tsx`
- **Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Interfaces**: `PascalCase`
- **Types**: `PascalCase`

### Code Organization

- One component per file
- Keep functions small and focused
- Use meaningful variable names
- Add comments for complex logic

### Formatting

We use Prettier for code formatting:

```bash
pnpm format
```

### Linting

We use ESLint for code quality:

```bash
pnpm lint
```

Fix automatically when possible:

```bash
pnpm lint --fix
```

## Testing

### Writing Tests

Place tests next to the code they test:

```
src/
  services/
    github.service.ts
    __tests__/
      github.service.test.ts
```

### Test Structure

```typescript
describe('ServiceName', () => {
  beforeEach(() => {
    // Setup
  });

  afterEach(() => {
    // Cleanup
  });

  describe('methodName', () => {
    it('should do something', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = someFunction(input);
      
      // Assert
      expect(result).toBe('expected');
    });

    it('should handle edge case', () => {
      // Test edge cases
    });
  });
});
```

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test --watch

# Run tests with coverage
pnpm test --coverage
```

## Database Changes

### Creating Migrations

1. **Modify Schema**
   Edit `apps/api/prisma/schema.prisma`

2. **Create Migration**
   ```bash
   pnpm --filter api prisma migrate dev --name descriptive_name
   ```

3. **Test Migration**
   ```bash
   pnpm --filter api prisma migrate reset
   ```

### Best Practices

- Always create migrations for schema changes
- Test migrations on a copy of production data
- Make migrations backward compatible when possible
- Document breaking changes

## GraphQL Changes

### Adding Queries/Mutations

1. **Update Schema** (`apps/api/src/graphql/schema.ts`)
   ```graphql
   type Query {
     newQuery(arg: String!): Result!
   }
   ```

2. **Add Resolver** (`apps/api/src/graphql/resolvers.ts`)
   ```typescript
   Query: {
     newQuery: async (_: any, args: { arg: string }) => {
       // Implementation
     }
   }
   ```

3. **Update Frontend** (`apps/web/src/graphql/queries.ts`)
   ```typescript
   export const NEW_QUERY = gql`
     query NewQuery($arg: String!) {
       newQuery(arg: $arg) {
         field
       }
     }
   `;
   ```

### Testing GraphQL

```typescript
// Test resolver
describe('Query.newQuery', () => {
  it('should return expected result', async () => {
    const result = await resolvers.Query.newQuery(
      null,
      { arg: 'test' },
      { loaders: mockLoaders }
    );
    expect(result).toBeDefined();
  });
});
```

## Documentation

### Code Documentation

Use JSDoc for functions:

```typescript
/**
 * Fetches repository data from GitHub API
 * @param owner - Repository owner
 * @param name - Repository name
 * @returns Repository data
 * @throws Error if repository not found
 */
async function getRepository(owner: string, name: string): Promise<Repository> {
  // Implementation
}
```

### README Updates

When adding features, update:
- Main README.md
- API documentation (docs/API.md)
- Deployment guide (docs/DEPLOYMENT.md)

## Pull Request Process

1. **Ensure CI Passes**
   - All tests pass
   - No linting errors
   - Build succeeds

2. **Update Documentation**
   - Add/update relevant docs
   - Update CHANGELOG.md

3. **Write Clear PR Description**
   ```markdown
   ## Description
   Brief description of changes
   
   ## Type of Change
   - [ ] Bug fix
   - [ ] New feature
   - [ ] Breaking change
   - [ ] Documentation update
   
   ## Testing
   How to test these changes
   
   ## Screenshots
   (if applicable)
   ```

4. **Request Review**
   - Assign relevant reviewers
   - Address feedback promptly

5. **Merge**
   - Squash commits when merging
   - Delete branch after merge

## Issue Reporting

### Bug Reports

Include:
- Description of the issue
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment (OS, Node version, etc.)
- Screenshots/logs if applicable

Template:
```markdown
**Describe the bug**
A clear description of what the bug is.

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '...'
3. See error

**Expected behavior**
What you expected to happen.

**Screenshots**
If applicable.

**Environment:**
- OS: [e.g., macOS]
- Node version: [e.g., 18.0.0]
- Browser: [e.g., Chrome 120]
```

### Feature Requests

Include:
- Description of the feature
- Use case / motivation
- Proposed implementation (optional)
- Examples from other projects (optional)

## Community Guidelines

### Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Focus on what's best for the project
- Show empathy towards others

### Communication

- Use clear, concise language
- Be patient with new contributors
- Ask questions when unclear
- Share knowledge and help others

## Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Credited in relevant documentation

## Getting Help

- **Questions**: Open a GitHub Discussion
- **Bugs**: Open a GitHub Issue
- **Security**: Email maintainers directly
- **Chat**: Join our Discord (if available)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Additional Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [GraphQL Best Practices](https://graphql.org/learn/best-practices/)
- [React Documentation](https://react.dev/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Apollo Server Documentation](https://www.apollographql.com/docs/apollo-server/)

---

Thank you for contributing to GitHub Analytics Platform! 🎉
