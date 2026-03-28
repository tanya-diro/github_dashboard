import type { GithubBranchDTO } from "@/types/github";
import type { GithubService } from "@/services/github/github.types";

export interface BranchService {
  listTopBranchesByCommitDate(owner: string, repo: string, limit: number): Promise<GithubBranchDTO[]>;
}

export class DefaultBranchService implements BranchService {
  constructor(private readonly github: GithubService) {}

  async listTopBranchesByCommitDate(owner: string, repo: string, limit: number): Promise<GithubBranchDTO[]> {
    const branches = await this.github.listBranches(owner, repo);
    return [...branches]
      .sort((a, b) => new Date(b.commitDate).getTime() - new Date(a.commitDate).getTime())
      .slice(0, limit);
  }
}
