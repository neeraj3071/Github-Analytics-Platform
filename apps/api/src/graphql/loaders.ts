import DataLoader from 'dataloader';
import { prisma } from '../utils/prisma';

export interface Loaders {
  userLoader: DataLoader<string, any>;
  commitLoader: DataLoader<string, any>;
  repositoryLoader: DataLoader<string, any>;
  commitFilesLoader: DataLoader<string, any[]>;
}

export function createLoaders(): Loaders {
  return {
    userLoader: new DataLoader(async (ids: readonly string[]) => {
      const users = await prisma.user.findMany({
        where: { id: { in: [...ids] } },
      });
      const userMap = new Map(users.map((user: any) => [user.id, user]));
      return ids.map(id => userMap.get(id) || null);
    }),

    commitLoader: new DataLoader(async (shas: readonly string[]) => {
      const commits = await prisma.commit.findMany({
        where: { sha: { in: [...shas] } },
        include: { author: true },
      });
      const commitMap = new Map(commits.map((commit: any) => [commit.sha, commit]));
      return shas.map(sha => commitMap.get(sha) || null);
    }),

    repositoryLoader: new DataLoader(async (ids: readonly string[]) => {
      const repositories = await prisma.repository.findMany({
        where: { id: { in: [...ids] } },
      });
      const repoMap = new Map(repositories.map((repo: any) => [repo.id, repo]));
      return ids.map(id => repoMap.get(id) || null);
    }),

    commitFilesLoader: new DataLoader(async (commitIds: readonly string[]) => {
      const files = await prisma.commitFile.findMany({
        where: { commitId: { in: [...commitIds] } },
      });

      const filesMap = new Map<string, any[]>();
      files.forEach((file: any) => {
        if (!filesMap.has(file.commitId)) {
          filesMap.set(file.commitId, []);
        }
        filesMap.get(file.commitId)!.push(file);
      });

      return commitIds.map(id => filesMap.get(id) || []);
    }),
  };
}
