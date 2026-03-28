import { differenceInDays } from "date-fns";
import { STALE_AFTER_DAYS } from "@/lib/config";

export type RepoUiStatus = "active" | "stale";

export interface RepoStatusFlags {
  activity: RepoUiStatus;
  noDocker: boolean;
  unusedDeps: boolean;
  staleDays: number | null;
  staleTier: "ok" | "30" | "60" | "90";
}

export function computeRepoStatusFlags(input: {
  lastUsedDate: string | null;
  hasDockerfile: boolean;
  dockerImageSizeMb: number | null;
  unusedDependencyCount: number;
}): RepoStatusFlags {
  const lu = input.lastUsedDate ? new Date(input.lastUsedDate) : null;
  const days = lu ? differenceInDays(new Date(), lu) : null;
  const activity: RepoUiStatus =
    lu && days !== null && days <= STALE_AFTER_DAYS ? "active" : "stale";
  const noDocker = !input.hasDockerfile && (input.dockerImageSizeMb == null || input.dockerImageSizeMb === 0);
  const unusedDeps = input.unusedDependencyCount > 0;

  let staleTier: RepoStatusFlags["staleTier"] = "ok";
  if (days === null || days >= 90) staleTier = "90";
  else if (days >= 60) staleTier = "60";
  else if (days >= 30) staleTier = "30";

  return {
    activity,
    noDocker,
    unusedDeps,
    staleDays: days,
    staleTier,
  };
}
