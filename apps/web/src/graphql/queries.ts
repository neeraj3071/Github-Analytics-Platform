import { gql } from '@apollo/client';

export const GET_REPOSITORY = gql`
  query GetRepository($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      id
      owner
      name
      fullName
      description
      defaultBranch
      stars
      forks
      openIssues
      lastSyncedAt
      createdAt
      updatedAt
    }
  }
`;

export const GET_REPOSITORIES = gql`
  query GetRepositories {
    repositories {
      id
      owner
      name
      fullName
      description
      lastSyncedAt
      stars
      forks
    }
  }
`;

export const SYNC_REPOSITORY = gql`
  mutation SyncRepository(
    $owner: String!
    $name: String!
    $from: DateTime
    $to: DateTime
    $branches: [String!]
  ) {
    syncRepository(owner: $owner, name: $name, from: $from, to: $to, branches: $branches) {
      id
      status
      startedAt
      progress {
        commitsFetched
        totalCommits
        message
      }
    }
  }
`;

export const GET_SYNC_JOB = gql`
  query GetSyncJob($jobId: ID!) {
    syncJob(jobId: $jobId) {
      id
      status
      startedAt
      completedAt
      error
      progress {
        commitsFetched
        totalCommits
        message
      }
    }
  }
`;

export const GET_COMMITS = gql`
  query GetCommits(
    $repoId: ID!
    $from: DateTime
    $to: DateTime
    $author: String
    $limit: Int
    $after: String
  ) {
    commits(repoId: $repoId, from: $from, to: $to, author: $author, limit: $limit, after: $after) {
      edges {
        node {
          id
          sha
          message
          committedAt
          additions
          deletions
          changedFiles
          author {
            login
            name
            avatarUrl
          }
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
`;

export const GET_CONTRIBUTORS = gql`
  query GetContributors($repoId: ID!, $from: DateTime, $to: DateTime) {
    contributors(repoId: $repoId, from: $from, to: $to) {
      user {
        id
        login
        name
        avatarUrl
      }
      totalCommits
      totalAdditions
      totalDeletions
      totalChanges
      firstCommitDate
      lastCommitDate
    }
  }
`;

export const GET_LANGUAGE_EVOLUTION = gql`
  query GetLanguageEvolution($repoId: ID!, $interval: LanguageInterval!) {
    languageEvolution(repoId: $repoId, interval: $interval) {
      id
      timestamp
      interval
      languages {
        language
        bytes
        percentage
      }
    }
  }
`;

export const GET_REFACTORINGS = gql`
  query GetRefactorings(
    $repoId: ID!
    $from: DateTime
    $to: DateTime
    $types: [String!]
    $category: RefactoringCategory
  ) {
    refactorings(repoId: $repoId, from: $from, to: $to, types: $types, category: $category) {
      id
      commitSha
      filePath
      refactoringType
      refactoringFamily
      category
      source
      confidence
      notes
      createdAt
    }
  }
`;

export const GET_REPO_SUMMARY = gql`
  query GetRepoSummary($repoId: ID!, $from: DateTime, $to: DateTime) {
    repoSummary(repoId: $repoId, from: $from, to: $to) {
      totalCommits
      totalAdditions
      totalDeletions
      totalChanges
      topContributors {
        user {
          login
          name
          avatarUrl
        }
        totalCommits
        totalAdditions
        totalDeletions
      }
      topRefactoringTypes {
        type
        count
      }
      dateRange {
        from
        to
      }
    }
  }
  `;

  export const DETECT_REFACTORINGS = gql`
    mutation DetectRefactorings($repositoryId: ID!, $commitSha: String!) {
      detectRefactoringsForCommit(repositoryId: $repositoryId, commitSha: $commitSha) {
        success
        commitSha
        message
        refactorings {
          id
          type
          description
          category
          filePath
          lineStart
          lineEnd
        }
      }
    }
`;
