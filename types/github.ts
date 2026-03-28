export type GithubRepoVisibility = "public" | "private" | "internal";

export interface GithubRepositoryDTO {
  id: number;
  nodeId: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  defaultBranch: string | null;
  archived: boolean;
  visibility: GithubRepoVisibility;
  pushedAt: string | null;
  updatedAt: string;
}

export interface GithubBranchDTO {
  name: string;
  commitSha: string;
  commitDate: string;
}

export interface GithubLanguageDTO {
  name: string;
  percentage: number;
  bytes: number;
}

export interface GithubWorkflowRunDTO {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  runStartedAt: string | null;
  updatedAt: string;
  htmlUrl: string;
}

export interface GithubCommitDTO {
  sha: string;
  date: string;
  message: string;
}
