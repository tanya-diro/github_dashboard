import type { DockerImageDTO } from "@/types/analysis";
import type {
  GithubBranchDTO,
  GithubCommitDTO,
  GithubLanguageDTO,
  GithubRepositoryDTO,
  GithubWorkflowRunDTO,
} from "@/types/github";

export interface GithubDockerRepositorySignals {
  hasDockerfile: boolean;
  /** GHCR / GitHub Packages metadata when a matching container package exists. */
  image: DockerImageDTO | null;
}

export interface GithubService {
  listOrganizationRepositories(org: string): Promise<GithubRepositoryDTO[]>;
  listBranches(owner: string, repo: string): Promise<GithubBranchDTO[]>;
  listLanguages(owner: string, repo: string): Promise<GithubLanguageDTO[]>;
  listWorkflowRuns(owner: string, repo: string, branch?: string): Promise<GithubWorkflowRunDTO[]>;
  getLatestCommitOnBranch(owner: string, repo: string, branch: string): Promise<GithubCommitDTO | null>;
  /** Lightweight manifest presence for technology / dependency routing */
  detectManifestHints(owner: string, repo: string, defaultBranch: string | null): Promise<string[]>;
  /** Dockerfile via Contents API; image size from GitHub Packages (GHCR) when package name matches the repo. */
  getDockerRepositorySignals(
    owner: string,
    repo: string,
    defaultBranch: string | null,
  ): Promise<GithubDockerRepositorySignals>;
}
