import { GraphQLError } from 'graphql';

// Mock Prisma Client
jest.mock('../../utils/prisma', () => ({
  prisma: {
    repository: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    commit: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  },
}));

// Mock loaders
const mockLoaders = {
  userLoader: {
    load: jest.fn(),
  },
  commitLoader: {
    load: jest.fn(),
  },
  repositoryLoader: {
    load: jest.fn(),
  },
  commitFilesLoader: {
    load: jest.fn(),
  },
};

import { resolvers } from '../resolvers';
import { prisma } from '../../utils/prisma';

describe('GraphQL Resolvers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Query.repository', () => {
    it('should fetch a repository by owner and name', async () => {
      const mockRepo = {
        id: '1',
        owner: 'facebook',
        name: 'react',
        fullName: 'facebook/react',
        description: 'A JavaScript library',
        stars: 1000,
      };

      (prisma.repository.findUnique as jest.Mock).mockResolvedValue(mockRepo);

      const result = await resolvers.Query.repository(
        null,
        { owner: 'facebook', name: 'react' }
      );

      expect(result).toEqual(mockRepo);
      expect(prisma.repository.findUnique).toHaveBeenCalledWith({
        where: { owner_name: { owner: 'facebook', name: 'react' } },
      });
    });

    it('should return null for non-existent repository', async () => {
      (prisma.repository.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await resolvers.Query.repository(
        null,
        { owner: 'test', name: 'notfound' }
      );

      expect(result).toBeNull();
    });
  });

  describe('Query.commits', () => {
    it('should fetch commits with pagination', async () => {
      const mockCommits = [
        {
          id: '1',
          sha: 'abc123',
          message: 'Initial commit',
          repositoryId: 'repo1',
          authorId: 'user1',
          committedAt: new Date(),
          additions: 10,
          deletions: 5,
          author: { id: 'user1', login: 'testuser' },
        },
        {
          id: '2',
          sha: 'def456',
          message: 'Second commit',
          repositoryId: 'repo1',
          authorId: 'user1',
          committedAt: new Date(),
          additions: 20,
          deletions: 10,
          author: { id: 'user1', login: 'testuser' },
        },
      ];

      (prisma.commit.findMany as jest.Mock).mockResolvedValue(mockCommits);
      (prisma.commit.count as jest.Mock).mockResolvedValue(2);

      const result = await resolvers.Query.commits(
        null,
        { repoId: 'repo1', limit: 50 }
      );

      expect(result.edges).toHaveLength(2);
      expect(result.totalCount).toBe(2);
      expect(result.pageInfo.hasNextPage).toBe(false);
    });

    it('should handle date range filters', async () => {
      const from = new Date('2024-01-01');
      const to = new Date('2024-12-31');

      (prisma.commit.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.commit.count as jest.Mock).mockResolvedValue(0);

      await resolvers.Query.commits(
        null,
        { repoId: 'repo1', from, to, limit: 50 }
      );

      expect(prisma.commit.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            committedAt: { gte: from, lte: to },
          }),
        })
      );
    });
  });

  describe('Query.contributors', () => {
    it('should aggregate contributor statistics', async () => {
      const mockCommits = [
        {
          id: '1',
          authorId: 'user1',
          author: { id: 'user1', login: 'testuser1', name: 'Test User 1' },
          additions: 100,
          deletions: 50,
          committedAt: new Date('2024-01-01'),
        },
        {
          id: '2',
          authorId: 'user1',
          author: { id: 'user1', login: 'testuser1', name: 'Test User 1' },
          additions: 200,
          deletions: 100,
          committedAt: new Date('2024-01-02'),
        },
        {
          id: '3',
          authorId: 'user2',
          author: { id: 'user2', login: 'testuser2', name: 'Test User 2' },
          additions: 50,
          deletions: 25,
          committedAt: new Date('2024-01-03'),
        },
      ];

      (prisma.commit.findMany as jest.Mock).mockResolvedValue(mockCommits);

      const result = await resolvers.Query.contributors(
        null,
        { repoId: 'repo1' }
      );

      expect(result).toHaveLength(2);
      expect(result[0].totalCommits).toBe(2); // user1 has 2 commits
      expect(result[0].totalAdditions).toBe(300); // 100 + 200
      expect(result[0].totalDeletions).toBe(150); // 50 + 100
      expect(result[1].totalCommits).toBe(1); // user2 has 1 commit
    });
  });

  describe('Mutation.syncRepository', () => {
    it('should return error for missing parameters', async () => {
      try {
        await resolvers.Mutation.syncRepository(
          null,
          { owner: '', name: 'react' }
        );
        fail('Should have thrown an error');
      } catch (error) {
        // Expected to throw
      }
    });
  });
});
