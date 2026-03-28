import type { RepositoryListFilters } from "@/repositories/repository.repository";

/** Client + URL state for the repository table (matches query param names). */
export type RepoTableInitialFilters = {
  q: string;
  technology: string;
  activity: "all" | "active" | "stale";
  docker: "any" | "yes" | "no";
  deps: "any" | "unused" | "clean";
};

function firstString(v: string | string[] | undefined): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && v[0] != null) return v[0];
  return "";
}

export function parseRepoTableSearchParams(
  sp: Record<string, string | string[] | undefined> | undefined,
): RepoTableInitialFilters {
  const q = firstString(sp?.q);
  const technology = firstString(sp?.technology) || "all";
  const act = firstString(sp?.activity);
  const activity: RepoTableInitialFilters["activity"] =
    act === "active" || act === "stale" ? act : "all";
  const dock = firstString(sp?.docker);
  const docker: RepoTableInitialFilters["docker"] =
    dock === "yes" || dock === "no" ? dock : "any";
  const dep = firstString(sp?.deps);
  const deps: RepoTableInitialFilters["deps"] =
    dep === "unused" || dep === "clean" ? dep : "any";
  return { q, technology, activity, docker, deps };
}

export function repoTableFiltersToListQuery(f: RepoTableInitialFilters): Pick<
  RepositoryListFilters,
  "search" | "technology" | "activity" | "docker" | "deps"
> {
  return {
    search: f.q.trim() || undefined,
    technology: f.technology !== "all" ? f.technology : undefined,
    activity: f.activity === "all" ? undefined : f.activity,
    docker: f.docker === "any" ? undefined : f.docker,
    deps: f.deps === "any" ? undefined : f.deps,
  };
}
