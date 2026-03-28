import type { GithubRepositoryDTO } from "@/types/github";

/** Split `owner/name` from GitHub `full_name` (e.g. `acme/api-service`). */
export function parseOwnerRepo(fullName: string): { owner: string; repo: string } | null {
  const i = fullName.indexOf("/");
  if (i <= 0 || i === fullName.length - 1) return null;
  const owner = fullName.slice(0, i);
  const repo = fullName.slice(i + 1);
  if (!owner || !repo) return null;
  return { owner, repo };
}

/** Latest activity date available from GET /orgs/{org}/repos only (no extra API calls). */
export function lastUsedDateFromRepoList(gr: Pick<GithubRepositoryDTO, "pushedAt" | "updatedAt">): Date {
  const times: number[] = [];
  if (gr.pushedAt) {
    const t = new Date(gr.pushedAt).getTime();
    if (!Number.isNaN(t)) times.push(t);
  }
  if (gr.updatedAt) {
    const t = new Date(gr.updatedAt).getTime();
    if (!Number.isNaN(t)) times.push(t);
  }
  return new Date(times.length ? Math.max(...times) : Date.now());
}
