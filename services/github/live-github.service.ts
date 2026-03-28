import type { DockerImageDTO } from "@/types/analysis";
import type {
  GithubBranchDTO,
  GithubCommitDTO,
  GithubLanguageDTO,
  GithubRepositoryDTO,
  GithubWorkflowRunDTO,
} from "@/types/github";
import { GithubRestClient } from "./github-client";
import type { GithubDockerRepositorySignals, GithubService } from "./github.types";
import { mapLanguages, mapRepo, mapWorkflowRun } from "./mappers";

type GhPackageVersion = {
  name?: string;
  created_at?: string;
  updated_at?: string;
  metadata?: { container?: { tags?: string[] } };
  package_files?: { size?: number }[];
};

function sumPackageFileBytes(v: GhPackageVersion): number {
  const files = v.package_files;
  if (!files?.length) return 0;
  let s = 0;
  for (const f of files) {
    const n = f.size;
    if (typeof n === "number" && Number.isFinite(n) && n > 0) s += n;
  }
  return s;
}

const MANIFEST_PATHS = [
  "package.json",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "requirements.txt",
  "pyproject.toml",
  "go.mod",
  "Cargo.toml",
  "Dockerfile",
] as const;

/** One GraphQL round-trip per page instead of 1 REST call per branch for commit dates. */
const BRANCH_HEADS_QUERY = `
query BranchHeads($owner: String!, $name: String!, $first: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    refs(refPrefix: "refs/heads/", first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        target {
          ... on Commit {
            oid
            committedDate
          }
        }
      }
    }
  }
}
`;

type BranchHeadsData = {
  repository: {
    refs: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: Array<{
        name: string;
        target: { oid?: string; committedDate?: string } | null;
      }>;
    };
  } | null;
};

export class LiveGithubService implements GithubService {
  constructor(private readonly client: GithubRestClient) {}

  async listOrganizationRepositories(org: string): Promise<GithubRepositoryDTO[]> {
    const rows = await this.client.requestJsonAllPages<Record<string, unknown>>(
      `/orgs/${encodeURIComponent(org)}/repos?type=all`,
      100,
    );
    return rows.map((raw) => mapRepo(raw));
  }

  async listBranches(owner: string, repo: string): Promise<GithubBranchDTO[]> {
    const useGql = process.env.GITHUB_USE_GRAPHQL_BRANCHES !== "false";
    if (useGql) {
      try {
        return await this.listBranchesGraphql(owner, repo);
      } catch {
        /* fall back to throttled REST */
      }
    }
    return this.listBranchesRestThrottled(owner, repo);
  }

  private async listBranchesGraphql(owner: string, repo: string): Promise<GithubBranchDTO[]> {
    const out: GithubBranchDTO[] = [];
    const batch = 80;
    let after: string | null = null;
    for (let pages = 0; pages < 30; pages++) {
      const data: BranchHeadsData = await this.client.graphql<BranchHeadsData>(BRANCH_HEADS_QUERY, {
        owner,
        name: repo,
        first: batch,
        after,
      });
      const refs = data.repository?.refs;
      if (!refs?.nodes?.length) break;
      for (const n of refs.nodes) {
        const shortName = n.name.replace(/^refs\/heads\//, "");
        const oid = n.target?.oid ?? "";
        const commitDate = n.target?.committedDate ?? new Date().toISOString();
        out.push({ name: shortName, commitSha: oid, commitDate });
      }
      if (!refs.pageInfo.hasNextPage || !refs.pageInfo.endCursor) break;
      after = refs.pageInfo.endCursor;
    }
    return out;
  }

  /** Fallback: cap branch commit lookups and pause between calls to limit rate / abuse flags. */
  private async listBranchesRestThrottled(owner: string, repo: string): Promise<GithubBranchDTO[]> {
    const out: GithubBranchDTO[] = [];
    const branchRows = await this.client.requestJsonAllPages<Record<string, unknown>>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`,
      100,
    );
    const maxCommits = Math.min(
      40,
      Math.max(5, parseInt(process.env.GITHUB_REST_BRANCH_COMMIT_MAX || "25", 10) || 25),
    );
    const delayMs = Math.min(
      2000,
      Math.max(0, parseInt(process.env.GITHUB_REST_BRANCH_COMMIT_DELAY_MS || "350", 10) || 350),
    );
    let n = 0;
    for (const b of branchRows) {
      const name = String(b.name);
      const sha = String((b.commit as Record<string, string>)?.sha ?? "");
      let commitDate = new Date().toISOString();
      if (n < maxCommits && sha) {
        try {
          const c = await this.client.requestJson<Record<string, unknown>>(
            `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${encodeURIComponent(sha)}`,
          );
          const commit = c.commit as Record<string, Record<string, string>> | undefined;
          commitDate = commit?.author?.date || commit?.committer?.date || commitDate;
        } catch {
          /* keep default */
        }
        n++;
        if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      }
      out.push({ name, commitSha: sha, commitDate });
    }
    return out;
  }

  async listLanguages(owner: string, repo: string): Promise<GithubLanguageDTO[]> {
    const raw = await this.client.requestJson<Record<string, number>>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`,
    );
    return mapLanguages(raw);
  }

  async listWorkflowRuns(owner: string, repo: string): Promise<GithubWorkflowRunDTO[]> {
    const data = await this.client.requestJson<{ workflow_runs?: Record<string, unknown>[] }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs?per_page=20`,
    );
    return (data.workflow_runs ?? []).map((r) => mapWorkflowRun(r));
  }

  async getLatestCommitOnBranch(
    owner: string,
    repo: string,
    branch: string,
  ): Promise<GithubCommitDTO | null> {
    try {
      const c = await this.client.requestJson<Record<string, unknown>>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${encodeURIComponent(branch)}`,
      );
      const commit = c.commit as Record<string, unknown> | undefined;
      const sha = String(c.sha ?? "");
      const author = commit?.author as Record<string, string> | undefined;
      const committer = commit?.committer as Record<string, string> | undefined;
      const date = author?.date || committer?.date || new Date().toISOString();
      const rawMsg = commit?.message;
      const message = typeof rawMsg === "string" ? rawMsg : "";
      return { sha, date, message };
    } catch {
      return null;
    }
  }

  async detectManifestHints(owner: string, repo: string, defaultBranch: string | null): Promise<string[]> {
    const ref = defaultBranch ?? "HEAD";
    const found: string[] = [];
    const gap = Math.min(
      500,
      Math.max(0, parseInt(process.env.GITHUB_MANIFEST_PROBE_DELAY_MS || "120", 10) || 120),
    );
    for (const path of MANIFEST_PATHS) {
      try {
        await this.client.requestJson<unknown>(
          `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path)}?ref=${encodeURIComponent(ref)}`,
        );
        found.push(path);
      } catch {
        /* missing or no access */
      }
      if (gap > 0) await new Promise((r) => setTimeout(r, gap));
    }
    return found;
  }

  async getDockerRepositorySignals(
    owner: string,
    repo: string,
    defaultBranch: string | null,
  ): Promise<GithubDockerRepositorySignals> {
    if (process.env.GITHUB_FETCH_DOCKER_METADATA === "false") {
      return { hasDockerfile: false, image: null };
    }

    const ref = encodeURIComponent((defaultBranch && defaultBranch.trim()) || "HEAD");
    const dockerMeta = await this.client.requestJsonIfExists<{ type?: string }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/Dockerfile?ref=${ref}`,
    );
    const hasDockerfile = dockerMeta?.type === "file";

    let image: DockerImageDTO | null = null;
    if (process.env.GITHUB_FETCH_PACKAGE_IMAGE_SIZE !== "false") {
      try {
        const version = await this.tryFetchLatestContainerPackageVersion(owner, repo);
        if (version) {
          const sizeBytes = sumPackageFileBytes(version);
          const tags = version.metadata?.container?.tags;
          const tag =
            (Array.isArray(tags) && tags.length ? tags[0] : undefined) ||
            (typeof version.name === "string" ? version.name : null) ||
            "latest";
          const pushed = version.updated_at || version.created_at || null;
          if (sizeBytes > 0) {
            image = {
              imageName: `ghcr.io/${owner}/${repo}`,
              tag: String(tag),
              sizeBytes,
              lastPushedAt: pushed,
              source: "github-packages",
            };
          }
        }
      } catch {
        /* e.g. missing read:packages — Dockerfile flag still useful */
      }
    }

    return { hasDockerfile, image };
  }

  private async tryFetchLatestContainerPackageVersion(
    owner: string,
    repo: string,
  ): Promise<GhPackageVersion | null> {
    const lower = repo.toLowerCase();
    const names = lower === repo ? [repo] : [lower, repo];
    const roots = [`/orgs/${encodeURIComponent(owner)}`, `/users/${encodeURIComponent(owner)}`];
    for (const root of roots) {
      for (const pkgName of names) {
        const path = `${root}/packages/container/${encodeURIComponent(pkgName)}/versions?per_page=1&state=active`;
        try {
          const list = await this.client.requestJsonIfExists<GhPackageVersion[]>(path);
          if (list?.length) return list[0]!;
        } catch {
          /* try next candidate */
        }
      }
    }
    return null;
  }
}
