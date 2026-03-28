import type { GithubLanguageDTO, GithubRepositoryDTO, GithubWorkflowRunDTO } from "@/types/github";

export function mapRepo(raw: Record<string, unknown>): GithubRepositoryDTO {
  return {
    id: Number(raw.id),
    nodeId: String(raw.node_id ?? raw.id),
    name: String(raw.name),
    fullName: String(raw.full_name),
    htmlUrl: String(raw.html_url),
    defaultBranch: raw.default_branch ? String(raw.default_branch) : null,
    archived: Boolean(raw.archived),
    visibility: (raw.visibility as GithubRepositoryDTO["visibility"]) || "public",
    pushedAt: raw.pushed_at ? String(raw.pushed_at) : null,
    updatedAt: String(raw.updated_at ?? raw.pushed_at ?? new Date().toISOString()),
  };
}

export function mapLanguages(raw: Record<string, number>): GithubLanguageDTO[] {
  const total = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(raw).map(([name, bytes]) => ({
    name,
    bytes,
    percentage: Math.round((bytes / total) * 1000) / 10,
  }));
}

export function mapWorkflowRun(raw: Record<string, unknown>): GithubWorkflowRunDTO {
  return {
    id: Number(raw.id),
    name: String(raw.name ?? "workflow"),
    status: String(raw.status ?? "unknown"),
    conclusion: raw.conclusion ? String(raw.conclusion) : null,
    runStartedAt: raw.run_started_at ? String(raw.run_started_at) : null,
    updatedAt: String(raw.updated_at ?? new Date().toISOString()),
    htmlUrl: String(raw.html_url ?? ""),
  };
}
