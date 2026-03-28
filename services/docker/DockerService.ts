import type { DockerImageDTO } from "@/types/analysis";
import type { GithubRepositoryDTO } from "@/types/github";

export interface DockerService {
  inspectRepositoryImage(
    owner: string,
    repo: string,
    meta: Pick<GithubRepositoryDTO, "fullName" | "defaultBranch">,
    hasDockerfile: boolean,
  ): Promise<DockerImageDTO | null>;
}

export class MockDockerService implements DockerService {
  async inspectRepositoryImage(
    owner: string,
    repo: string,
    _meta: Pick<GithubRepositoryDTO, "fullName" | "defaultBranch">,
    hasDockerfile: boolean,
  ): Promise<DockerImageDTO | null> {
    if (!hasDockerfile) return null;
    const imageName = `ghcr.io/${owner}/${repo}`;
    return {
      imageName,
      tag: "latest",
      sizeBytes: Math.floor(80 + Math.random() * 400) * 1024 * 1024,
      lastPushedAt: new Date(Date.now() - 86400000 * Math.floor(Math.random() * 14)).toISOString(),
      source: "mock",
    };
  }
}

/**
 * Registry inspection adapter — extend with crane/skopeo/docker registry HTTP API when credentials exist.
 */
export class RegistryDockerService implements DockerService {
  constructor(private readonly inner: DockerService = new MockDockerService()) {}

  async inspectRepositoryImage(
    owner: string,
    repo: string,
    meta: Pick<GithubRepositoryDTO, "fullName" | "defaultBranch">,
    hasDockerfile: boolean,
  ): Promise<DockerImageDTO | null> {
    if (process.env.DOCKER_REGISTRY_TOKEN && process.env.DOCKER_INSPECT_IMAGE) {
      // Placeholder for real registry round-trip; falls back until implemented.
    }
    return this.inner.inspectRepositoryImage(owner, repo, meta, hasDockerfile);
  }
}
