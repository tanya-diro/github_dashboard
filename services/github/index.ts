import { isGithubMockMode } from "@/lib/config";
import { GithubRestClient } from "./github-client";
import type { GithubService } from "./github.types";
import { LiveGithubService } from "./live-github.service";
import { MockGithubService } from "./mock-github.service";

export type { GithubService } from "./github.types";
export { GithubRestClient, GithubApiError } from "./github-client";

export function createGithubService(): GithubService {
  if (isGithubMockMode()) return new MockGithubService();
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) return new MockGithubService();
  const client = new GithubRestClient({ token });
  return new LiveGithubService(client);
}

export function parseOwnerRepo(fullName: string): { owner: string; repo: string } {
  const [owner, repo] = fullName.split("/");
  return { owner: owner ?? "", repo: repo ?? "" };
}
