import type { GithubRepositoryDTO, GithubWorkflowRunDTO } from "@/types/github";
import type { ActivityEventDTO } from "@/types/analysis";
import type { GithubService } from "@/services/github/github.types";

export interface ActivityService {
  collectRecentActivity(
    owner: string,
    repo: string,
    repoMeta: Pick<GithubRepositoryDTO, "pushedAt" | "updatedAt">,
  ): Promise<{ events: ActivityEventDTO[]; lastUsed: Date }>;
}

export class DefaultActivityService implements ActivityService {
  constructor(private readonly github: GithubService) {}

  async collectRecentActivity(
    owner: string,
    repo: string,
    repoMeta: Pick<GithubRepositoryDTO, "pushedAt" | "updatedAt">,
  ): Promise<{ events: ActivityEventDTO[]; lastUsed: Date }> {
    const runs = await this.github.listWorkflowRuns(owner, repo);
    const events: ActivityEventDTO[] = runs.slice(0, 15).map((r) => mapWorkflowToEvent(r));

    const commitDates: Date[] = [];
    if (repoMeta.pushedAt) commitDates.push(new Date(repoMeta.pushedAt));
    if (repoMeta.updatedAt) commitDates.push(new Date(repoMeta.updatedAt));

    const wfDates = runs
      .map((r) => r.updatedAt || r.runStartedAt)
      .filter(Boolean)
      .map((d) => new Date(d!));

    const all = [...wfDates, ...commitDates].filter((d) => !Number.isNaN(d.getTime()));
    const lastUsed = all.length ? new Date(Math.max(...all.map((d) => d.getTime()))) : new Date();

    if (repoMeta.pushedAt) {
      events.push({
        type: "PUSH",
        eventDate: repoMeta.pushedAt,
        source: "repository.pushed_at",
      });
    }

    return { events, lastUsed };
  }
}

function mapWorkflowToEvent(r: GithubWorkflowRunDTO): ActivityEventDTO {
  return {
    type: "WORKFLOW_RUN",
    eventDate: r.updatedAt || r.runStartedAt || new Date().toISOString(),
    source: "github-actions",
    payload: {
      id: r.id,
      name: r.name,
      status: r.status,
      conclusion: r.conclusion,
      htmlUrl: r.htmlUrl,
    },
  };
}
