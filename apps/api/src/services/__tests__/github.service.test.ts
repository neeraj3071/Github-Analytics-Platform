// Mock Octokit
jest.mock('@octokit/rest', () => ({
  Octokit: jest.fn().mockImplementation(() => ({
    repos: {
      get: jest.fn(),
      listCommits: jest.fn(),
      getCommit: jest.fn(),
      getContributorsStats: jest.fn(),
      listLanguages: jest.fn(),
    },
    rateLimit: {
      get: jest.fn(),
    },
  })),
}));

// Mock Redis
jest.mock('../../utils/redis', () => ({
  cacheGet: jest.fn(),
  cacheSet: jest.fn(),
}));

import { GitHubService } from '../github.service';
import { cacheGet, cacheSet } from '../../utils/redis';

describe('GitHubService', () => {
  let githubService: GitHubService;
  let mockOctokit: any;

  beforeEach(() => {
    jest.clearAllMocks();
    githubService = new GitHubService('test_token');
    mockOctokit = (githubService as any).octokit;
  });

  describe('getRepository', () => {
    it('should fetch repository data from GitHub API', async () => {
      const mockRepoData = {
        data: {
          owner: { login: 'facebook' },
          name: 'react',
          full_name: 'facebook/react',
          description: 'A JavaScript library',
          default_branch: 'main',
          stargazers_count: 1000,
          forks_count: 500,
          open_issues_count: 100,
          created_at: '2013-05-24T16:15:54Z',
        },
      };

      (cacheGet as jest.Mock).mockResolvedValue(null);
      mockOctokit.repos.get.mockResolvedValue(mockRepoData);

      const result = await githubService.getRepository('facebook', 'react');

      expect(result.owner).toBe('facebook');
      expect(result.name).toBe('react');
      expect(result.stars).toBe(1000);
      expect(cacheSet).toHaveBeenCalled();
    });

    it('should return cached data if available', async () => {
      const cachedData = {
        owner: 'facebook',
        name: 'react',
        fullName: 'facebook/react',
        stars: 1000,
      };

      (cacheGet as jest.Mock).mockResolvedValue(cachedData);

      const result = await githubService.getRepository('facebook', 'react');

      expect(result).toEqual(cachedData);
      expect(mockOctokit.repos.get).not.toHaveBeenCalled();
    });
  });

  describe('getCommit', () => {
    it('should fetch commit details from GitHub API', async () => {
      const mockCommitData = {
        data: {
          sha: 'abc123',
          commit: {
            message: 'Test commit',
            author: {
              name: 'Test User',
              email: 'test@example.com',
              date: '2024-01-01T00:00:00Z',
            },
          },
          author: {
            login: 'testuser',
            avatar_url: 'https://example.com/avatar.jpg',
            type: 'User',
          },
          stats: {
            additions: 10,
            deletions: 5,
            total: 15,
          },
          files: [
            {
              filename: 'test.ts',
              status: 'modified',
              additions: 10,
              deletions: 5,
              changes: 15,
              patch: '@@ test patch @@',
            },
          ],
          parents: [{ sha: 'parent123' }],
        },
      };

      (cacheGet as jest.Mock).mockResolvedValue(null);
      mockOctokit.repos.getCommit.mockResolvedValue(mockCommitData);

      const result = await githubService.getCommit('facebook', 'react', 'abc123');

      expect(result.sha).toBe('abc123');
      expect(result.message).toBe('Test commit');
      expect(result.author.login).toBe('testuser');
      expect(result.stats.additions).toBe(10);
      expect(result.files).toHaveLength(1);
    });
  });

  describe('listCommits', () => {
    it('should iterate through commit pages', async () => {
      const mockCommitsPage1 = {
        data: Array(100).fill({ sha: 'commit' }),
      };

      const mockCommitsPage2 = {
        data: Array(50).fill({ sha: 'commit' }),
      };

      mockOctokit.repos.listCommits
        .mockResolvedValueOnce(mockCommitsPage1)
        .mockResolvedValueOnce(mockCommitsPage2)
        .mockResolvedValueOnce({ data: [] });

      const pages = [];
      for await (const page of githubService.listCommits('facebook', 'react')) {
        pages.push(page);
      }

      expect(pages).toHaveLength(2);
      expect(pages[0]).toHaveLength(100);
      expect(pages[1]).toHaveLength(50);
    });
  });

  describe('getRateLimitStatus', () => {
    it('should return rate limit information', async () => {
      const mockRateLimit = {
        data: {
          rate: {
            limit: 5000,
            remaining: 4999,
            reset: 1609459200,
          },
        },
      };

      mockOctokit.rateLimit.get.mockResolvedValue(mockRateLimit);

      const result = await githubService.getRateLimitStatus();

      expect(result.limit).toBe(5000);
      expect(result.remaining).toBe(4999);
      expect(result.reset).toBeInstanceOf(Date);
    });
  });
});
