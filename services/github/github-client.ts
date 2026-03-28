type FetchLike = typeof fetch;

export interface GithubClientOptions {
  token: string;
  baseUrl?: string;
  userAgent?: string;
  fetchImpl?: FetchLike;
  maxRetries?: number;
}

export class GithubApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: string,
  ) {
    super(message);
    this.name = "GithubApiError";
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function summarizeGithubErrorBody(status: number, body: string): string {
  try {
    const j = JSON.parse(body) as { message?: string };
    if (j?.message && typeof j.message === "string") {
      let msg = j.message;
      if (/sso|saml|organization's SAML|grant your personal access token/i.test(msg)) {
        msg +=
          " — For SAML-enabled orgs: GitHub → Settings → Developer settings → your token → enable SSO for the organization (or re-authorize the fine-grained token).";
      }
      if (/scraping|terms of service|rate limit exceeded for user/i.test(msg)) {
        msg +=
          " — Pace scans: raise GITHUB_SCAN_REPO_DELAY_MS (e.g. 1500–2500) and GITHUB_RATE_LIMIT_FLOOR (e.g. 1500) in .env, restart the app, and wait for the limit window to reset before scanning again.";
      }
      return msg;
    }
  } catch {
    /* ignore */
  }
  return `GitHub API error ${status}`;
}

function isGithubRateLimit403Or429(status: number, body: string, remaining: number): boolean {
  if (status === 429) return true;
  if (status !== 403) return false;
  if (remaining === 0) return true;
  return /rate limit|abuse detection|secondary rate limit|too many requests|exceeded a secondary/i.test(body);
}

function computeRateLimitWaitMs(
  retryAfterHeader: string | null,
  resetHeader: string | null,
  attempt: number,
): number {
  if (retryAfterHeader) {
    const sec = parseInt(retryAfterHeader, 10);
    if (!Number.isNaN(sec)) return sec * 1000 + attempt * 250;
  }
  if (resetHeader) {
    const resetAt = parseInt(resetHeader, 10) * 1000;
    return Math.max(2000, resetAt - Date.now() + attempt * 500);
  }
  return 3000 * (attempt + 1);
}

export class GithubRestClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly userAgent: string;
  private readonly fetchImpl: FetchLike;
  private readonly maxRetries: number;
  private rateRemaining: number | null = null;
  private rateResetAtMs: number | null = null;

  constructor(opts: GithubClientOptions) {
    this.token = opts.token;
    this.baseUrl = opts.baseUrl ?? "https://api.github.com";
    this.userAgent = opts.userAgent ?? "internal-github-dashboard/1.0";
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.maxRetries = opts.maxRetries ?? 5;
  }

  private async paceIfUnderFloor() {
    const floor = parseInt(process.env.GITHUB_RATE_LIMIT_FLOOR || "400", 10);
    const safeFloor = Number.isFinite(floor) && floor > 0 ? Math.min(floor, 4900) : 400;
    if (
      this.rateRemaining != null &&
      this.rateRemaining < safeFloor &&
      this.rateResetAtMs != null &&
      this.rateResetAtMs > Date.now()
    ) {
      const wait = this.rateResetAtMs - Date.now() + 2500;
      if (wait > 0 && wait < 3_600_000) {
        await sleep(wait);
      }
      this.rateRemaining = null;
      this.rateResetAtMs = null;
    }
  }

  private recordRateLimitFromResponse(res: Response) {
    const r = res.headers.get("x-ratelimit-remaining");
    const reset = res.headers.get("x-ratelimit-reset");
    if (r != null) {
      const n = parseInt(r, 10);
      if (!Number.isNaN(n)) this.rateRemaining = n;
    }
    if (reset != null) {
      const u = parseInt(reset, 10) * 1000;
      if (!Number.isNaN(u)) this.rateResetAtMs = u;
    }
  }

  /**
   * GitHub GraphQL API (same rate limit pool as REST). Used to batch branch + commit dates in one call per repo.
   */
  async graphql<TData>(query: string, variables: Record<string, unknown>): Promise<TData> {
    for (let attempt = 0; attempt <= 5; attempt++) {
      await this.paceIfUnderFloor();
      const res = await this.fetchImpl(`${this.baseUrl}/graphql`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
          "User-Agent": this.userAgent,
        },
        body: JSON.stringify({ query, variables }),
      });

      const text = await res.text();
      this.recordRateLimitFromResponse(res);

      const remainingRaw = res.headers.get("x-ratelimit-remaining");
      const remaining = remainingRaw != null ? parseInt(remainingRaw, 10) : NaN;
      const reset = res.headers.get("x-ratelimit-reset");
      const retryAfter = res.headers.get("retry-after");

      if (!res.ok) {
        if (
          attempt < 5 &&
          isGithubRateLimit403Or429(res.status, text, Number.isNaN(remaining) ? -1 : remaining)
        ) {
          await sleep(Math.min(computeRateLimitWaitMs(retryAfter, reset, attempt), 120_000));
          continue;
        }
        throw new GithubApiError(summarizeGithubErrorBody(res.status, text), res.status, text);
      }

      let parsed: { data?: TData; errors?: { message: string }[] };
      try {
        parsed = JSON.parse(text) as { data?: TData; errors?: { message: string }[] };
      } catch {
        throw new GithubApiError("Invalid JSON from GitHub GraphQL", res.status, text);
      }

      if (parsed.errors?.length) {
        const msg = parsed.errors.map((e) => e.message).join("; ");
        if (attempt < 5 && /rate limit|abuse|secondary/i.test(msg)) {
          await sleep(Math.min(computeRateLimitWaitMs(retryAfter, reset, attempt), 120_000));
          continue;
        }
        throw new GithubApiError(msg, res.status, text);
      }

      if (parsed.data === undefined) {
        throw new GithubApiError("GraphQL returned no data", res.status, text);
      }

      if (!Number.isNaN(remaining) && remaining < 80) {
        await sleep(1500);
      }

      return parsed.data;
    }

    throw new Error("GitHub GraphQL request failed after retries");
  }

  async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const url = path.startsWith("http") ? path : `${this.baseUrl}${path}`;
    let attempt = 0;

    while (attempt <= this.maxRetries) {
      await this.paceIfUnderFloor();
      const res = await this.fetchImpl(url, {
        ...init,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${this.token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": this.userAgent,
          ...(init?.headers as Record<string, string>),
        },
      });

      const remainingRaw = res.headers.get("x-ratelimit-remaining");
      const remaining = remainingRaw != null ? parseInt(remainingRaw, 10) : NaN;
      const reset = res.headers.get("x-ratelimit-reset");
      const retryAfter = res.headers.get("retry-after");
      const text = await res.text();
      this.recordRateLimitFromResponse(res);

      if (res.ok) {
        if (!Number.isNaN(remaining) && remaining < 80) {
          await sleep(1500);
        }
        try {
          return JSON.parse(text) as T;
        } catch {
          throw new GithubApiError("Invalid JSON from GitHub", res.status, text);
        }
      }

      if (isGithubRateLimit403Or429(res.status, text, Number.isNaN(remaining) ? -1 : remaining)) {
        const waitMs = computeRateLimitWaitMs(retryAfter, reset, attempt);
        if (attempt < this.maxRetries && waitMs < 180_000) {
          await sleep(Math.min(waitMs, 90_000));
          attempt++;
          continue;
        }
        throw new GithubApiError(summarizeGithubErrorBody(res.status, text), res.status, text);
      }

      if (res.status === 403) {
        throw new GithubApiError(summarizeGithubErrorBody(403, text), 403, text);
      }

      if (res.status >= 500 && attempt < this.maxRetries) {
        await sleep(500 * Math.pow(2, attempt));
        attempt++;
        continue;
      }

      throw new GithubApiError(summarizeGithubErrorBody(res.status, text), res.status, text);
    }

    throw new Error("GitHub request failed");
  }

  /** Like {@link requestJson} but returns `null` on 404 (no throw). Still retries rate limits / 5xx. */
  async requestJsonIfExists<T>(path: string): Promise<T | null> {
    const url = path.startsWith("http") ? path : `${this.baseUrl}${path}`;
    let attempt = 0;

    while (attempt <= this.maxRetries) {
      await this.paceIfUnderFloor();
      const res = await this.fetchImpl(url, {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${this.token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": this.userAgent,
        },
      });

      const remainingRaw = res.headers.get("x-ratelimit-remaining");
      const remaining = remainingRaw != null ? parseInt(remainingRaw, 10) : NaN;
      const reset = res.headers.get("x-ratelimit-reset");
      const retryAfter = res.headers.get("retry-after");
      const text = await res.text();
      this.recordRateLimitFromResponse(res);

      if (res.status === 404) {
        return null;
      }

      if (res.ok) {
        if (!Number.isNaN(remaining) && remaining < 80) {
          await sleep(1500);
        }
        try {
          return JSON.parse(text) as T;
        } catch {
          throw new GithubApiError("Invalid JSON from GitHub", res.status, text);
        }
      }

      if (isGithubRateLimit403Or429(res.status, text, Number.isNaN(remaining) ? -1 : remaining)) {
        const waitMs = computeRateLimitWaitMs(retryAfter, reset, attempt);
        if (attempt < this.maxRetries && waitMs < 180_000) {
          await sleep(Math.min(waitMs, 90_000));
          attempt++;
          continue;
        }
        throw new GithubApiError(summarizeGithubErrorBody(res.status, text), res.status, text);
      }

      if (res.status === 403) {
        throw new GithubApiError(summarizeGithubErrorBody(403, text), 403, text);
      }

      if (res.status >= 500 && attempt < this.maxRetries) {
        await sleep(500 * Math.pow(2, attempt));
        attempt++;
        continue;
      }

      throw new GithubApiError(summarizeGithubErrorBody(res.status, text), res.status, text);
    }

    throw new Error("GitHub request failed");
  }

  /**
   * Fetches every page using explicit `page=` — avoids relying on `Link` parsing (easy to get wrong;
   * default page size is 30 so a broken parser caps results around that).
   */
  async requestJsonAllPages<T>(relativePath: string, perPage = 100): Promise<T[]> {
    const u = new URL(relativePath, "https://api.github.com");
    u.searchParams.set("per_page", String(Math.min(100, Math.max(1, perPage))));
    const pathname = u.pathname;
    const all: T[] = [];
    const pageSize = parseInt(u.searchParams.get("per_page") || "100", 10);

    for (let page = 1; page <= 10_000; page++) {
      u.searchParams.set("page", String(page));
      const path = `${pathname}?${u.searchParams.toString()}`;
      const batch = await this.requestJson<unknown>(path);
      if (!Array.isArray(batch) || batch.length === 0) break;
      all.push(...(batch as T[]));
      if (batch.length < pageSize) break;
    }

    return all;
  }

  async *paginate<T>(firstPath: string): AsyncGenerator<T[], void, unknown> {
    let next: string | null = firstPath;
    while (next) {
      const requestUrl: string = next.startsWith("http") ? next : `${this.baseUrl}${next}`;
      const res = await this.fetchImpl(requestUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${this.token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": this.userAgent,
        },
      });
      if (!res.ok) {
        const text = await res.text();
        throw new GithubApiError(`GitHub API error ${res.status}`, res.status, text);
      }
      const data = (await res.json()) as T[];
      yield data;
      const link = res.headers.get("link");
      next = parseNextUrlFromLinkHeader(link);
    }
  }
}

/** RFC 5988-style Link header: extract URL for rel=next */
export function parseNextUrlFromLinkHeader(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  const parts = linkHeader.split(/,(?=\s*<)/);
  for (const raw of parts) {
    const p = raw.trim();
    const urlMatch = p.match(/^<([^>]+)>/);
    if (!urlMatch) continue;
    const relMatch = p.match(/\brel=(?:"([^"]+)"|([a-z]+))/i);
    if (!relMatch) continue;
    const rel = (relMatch[1] || relMatch[2] || "").split(/[\s,]+/);
    if (rel.includes("next")) {
      return urlMatch[1];
    }
  }
  return null;
}
