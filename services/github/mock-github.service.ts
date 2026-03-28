import {
  MOCK_REPO_TEMPLATES,
  topBranches,
} from "@/lib/mock-repo-templates";
import type { DockerImageDTO } from "@/types/analysis";
import type {
  GithubBranchDTO,
  GithubCommitDTO,
  GithubLanguageDTO,
  GithubRepositoryDTO,
  GithubWorkflowRunDTO,
} from "@/types/github";
import type { GithubDockerRepositorySignals, GithubService } from "./github.types";

export class MockGithubService implements GithubService {
  async listOrganizationRepositories(org: string): Promise<GithubRepositoryDTO[]> {
    return MOCK_REPO_TEMPLATES.filter((t) => t.repo.fullName.startsWith(`${org}/`)).map((t) => ({
      ...t.repo,
    }));
  }

  async listBranches(_owner: string, repo: string): Promise<GithubBranchDTO[]> {
    const t = MOCK_REPO_TEMPLATES.find((x) => x.repo.name === repo || x.repo.fullName.endsWith(`/${repo}`));
    if (!t) return [];
    return topBranches(t, 50);
  }

  async listLanguages(_owner: string, repo: string): Promise<GithubLanguageDTO[]> {
    const t = MOCK_REPO_TEMPLATES.find((x) => x.repo.name === repo || x.repo.fullName.endsWith(`/${repo}`));
    if (!t) return [];
    const total = Object.values(t.languagesFromApi).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(t.languagesFromApi).map(([name, bytes]) => ({
      name,
      bytes,
      percentage: Math.round((bytes / total) * 1000) / 10,
    }));
  }

  async listWorkflowRuns(_owner: string, repo: string): Promise<GithubWorkflowRunDTO[]> {
    const t = MOCK_REPO_TEMPLATES.find((x) => x.repo.name === repo || x.repo.fullName.endsWith(`/${repo}`));
    return t?.workflowRuns ?? [];
  }

  async getLatestCommitOnBranch(_owner: string, repo: string, branch: string): Promise<GithubCommitDTO | null> {
    const t = MOCK_REPO_TEMPLATES.find((x) => x.repo.name === repo || x.repo.fullName.endsWith(`/${repo}`));
    const b = t?.branches.find((br) => br.name === branch);
    if (!b) return null;
    return { sha: b.commitSha, date: b.commitDate, message: "mock commit" };
  }

  async detectManifestHints(_owner: string, repo: string, _defaultBranch: string | null): Promise<string[]> {
    const t = MOCK_REPO_TEMPLATES.find((x) => x.repo.name === repo || x.repo.fullName.endsWith(`/${repo}`));
    return t?.manifests ?? [];
  }

  async getDockerRepositorySignals(
    owner: string,
    repo: string,
    _defaultBranch: string | null,
  ): Promise<GithubDockerRepositorySignals> {
    const t = MOCK_REPO_TEMPLATES.find(
      (x) => x.repo.fullName === `${owner}/${repo}` || x.repo.name === repo,
    );
    if (!t) return { hasDockerfile: false, image: null };
    if (!t.docker || !t.hasDockerfile) {
      return { hasDockerfile: t.hasDockerfile, image: null };
    }
    const image: DockerImageDTO = {
      imageName: t.docker.imageName,
      tag: t.docker.tag,
      sizeBytes: t.docker.sizeBytes ?? null,
      lastPushedAt: t.docker.lastPushedAt ?? null,
      source: "mock",
    };
    return { hasDockerfile: true, image };
  }
}
