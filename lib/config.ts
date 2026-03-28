export const STALE_AFTER_DAYS = 30;

export function isGithubMockMode(): boolean {
  if (process.env.GITHUB_USE_MOCK === "true") return true;
  if (process.env.GITHUB_USE_MOCK === "false") return false;
  return !process.env.GITHUB_TOKEN?.trim();
}

export function getGithubOrg(): string {
  return process.env.GITHUB_ORG?.trim() || "demo-org";
}

export function getSessionSecret(): string {
  return process.env.INTERNAL_SESSION_SECRET?.trim() || "dev-only-change-me";
}

export function getInternalPassword(): string {
  return process.env.INTERNAL_DASHBOARD_PASSWORD?.trim() || "changeme";
}

/** Pause between repositories during scan to avoid GitHub secondary rate limits (ms). */
export function getScanRepoDelayMs(): number {
  const n = parseInt(process.env.GITHUB_SCAN_REPO_DELAY_MS || "800", 10);
  if (!Number.isFinite(n) || n < 0) return 800;
  return Math.min(n, 120_000);
}
