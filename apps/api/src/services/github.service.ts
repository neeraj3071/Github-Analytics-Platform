import { Octokit } from '@octokit/rest';
import Bottleneck from 'bottleneck';
import { logger } from '../utils/logger';
import { cacheGet, cacheSet } from '../utils/redis';

export class GitHubService {
  private octokit: Octokit;
  private limiter: Bottleneck;

  constructor(token?: string) {
    this.octokit = new Octokit({
      auth: token || process.env.GITHUB_TOKEN,
    });

    // Rate limiting: 5000 requests/hour for authenticated users
    // Conservative settings: 1 request per 750ms = ~4800/hour
    this.limiter = new Bottleneck({
      minTime: 750,
      maxConcurrent: 1,
    });
  }

  async getRepository(owner: string, repo: string) {
    const cacheKey = `repo:${owner}/${repo}`;
    const cached = await cacheGet<any>(cacheKey);
    if (cached) return cached;

    const response = await this.limiter.schedule(() =>
      this.octokit.repos.get({ owner, repo })
    );

    const data = {
      owner: response.data.owner.login,
      name: response.data.name,
      fullName: response.data.full_name,
      description: response.data.description,
      defaultBranch: response.data.default_branch,
      stars: response.data.stargazers_count,
      forks: response.data.forks_count,
      openIssues: response.data.open_issues_count,
      createdAt: new Date(response.data.created_at),
    };

    await cacheSet(cacheKey, data, 3600); // Cache for 1 hour
    return data;
  }

  async *listCommits(
    owner: string,
    repo: string,
    options: {
      sha?: string;
      since?: string;
      until?: string;
      perPage?: number;
    } = {}
  ) {
    const perPage = options.perPage || 100;
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      try {
        const response = await this.limiter.schedule(() =>
          this.octokit.repos.listCommits({
            owner,
            repo,
            sha: options.sha,
            since: options.since,
            until: options.until,
            per_page: perPage,
            page,
          })
        );

        if (response.data.length === 0) {
          hasMore = false;
          break;
        }

        yield response.data;

        hasMore = response.data.length === perPage;
        page++;
      } catch (error: any) {
        logger.error(
          { error: error.message, owner, repo, page },
          'Error fetching commits page'
        );
        throw error;
      }
    }
  }

  async getCommit(owner: string, repo: string, sha: string) {
    const cacheKey = `commit:${owner}/${repo}/${sha}`;
    const cached = await cacheGet<any>(cacheKey);
    if (cached) return cached;

    const response = await this.limiter.schedule(() =>
      this.octokit.repos.getCommit({
        owner,
        repo,
        ref: sha,
      })
    );

    const commit = response.data;
    const data = {
      sha: commit.sha,
      message: commit.commit.message,
      author: {
        login: commit.author?.login || commit.commit.author?.name || 'unknown',
        name: commit.commit.author?.name,
        email: commit.commit.author?.email,
        avatarUrl: commit.author?.avatar_url,
        type: commit.author?.type || 'User',
      },
      committedAt: new Date(commit.commit.author?.date || Date.now()),
      stats: {
        additions: commit.stats?.additions || 0,
        deletions: commit.stats?.deletions || 0,
        total: commit.stats?.total || 0,
      },
      files:
        commit.files?.map((file: any) => ({
          filename: file.filename,
          status: file.status,
          additions: file.additions,
          deletions: file.deletions,
          changes: file.changes,
          patch: file.patch,
          previousFilename: file.previous_filename,
        })) || [],
      parents: commit.parents?.map((p: any) => p.sha) || [],
    };

    await cacheSet(cacheKey, data, 7200); // Cache for 2 hours
    return data;
  }

  async getContributorStats(owner: string, repo: string) {
    const cacheKey = `contributors:${owner}/${repo}`;
    const cached = await cacheGet<any>(cacheKey);
    if (cached) return cached;

    const response = await this.limiter.schedule(() =>
      this.octokit.repos.getContributorsStats({
        owner,
        repo,
      })
    );

    const data = response.data;
    await cacheSet(cacheKey, data, 3600); // Cache for 1 hour
    return data;
  }

  async getLanguages(owner: string, repo: string) {
    const cacheKey = `languages:${owner}/${repo}`;
    const cached = await cacheGet<any>(cacheKey);
    if (cached) return cached;

    const response = await this.limiter.schedule(() =>
      this.octokit.repos.listLanguages({
        owner,
        repo,
      })
    );

    const data = response.data;
    await cacheSet(cacheKey, data, 86400); // Cache for 24 hours
    return data;
  }

  async *listReleases(owner: string, repo: string) {
    let page = 1;
    const perPage = 100;

    while (true) {
      const response = await this.limiter.schedule(() =>
        this.octokit.repos.listReleases({
          owner,
          repo,
          per_page: perPage,
          page,
        })
      );

      if (response.data.length === 0) break;

      yield response.data.map((release: any) => ({
        tagName: release.tag_name,
        name: release.name,
        commitSha: release.target_commitish,
        createdAt: new Date(release.created_at),
        publishedAt: release.published_at ? new Date(release.published_at) : null,
        body: release.body,
        draft: release.draft,
        prerelease: release.prerelease,
      }));

      if (response.data.length < perPage) break;
      page++;
    }
  }

  async *listTags(owner: string, repo: string) {
    let page = 1;
    const perPage = 100;

    while (true) {
      const response = await this.limiter.schedule(() =>
        this.octokit.repos.listTags({
          owner,
          repo,
          per_page: perPage,
          page,
        })
      );

      if (response.data.length === 0) break;

      yield response.data.map((tag: any) => ({
        name: tag.name,
        commitSha: tag.commit.sha,
      }));

      if (response.data.length < perPage) break;
      page++;
    }
  }

  async getRateLimitStatus() {
    const response = await this.octokit.rateLimit.get();
    return {
      limit: response.data.rate.limit,
      remaining: response.data.rate.remaining,
      reset: new Date(response.data.rate.reset * 1000),
    };
  }
}

export const githubService = new GitHubService();
