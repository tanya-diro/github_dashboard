import type { RepoRow } from "@/components/repositories/repo-data-table";

type PrismaRepoListItem = {
  id: string;
  name: string;
  fullName: string;
  url: string;
  organization: { githubLogin: string; name: string };
  primaryTechnology: string | null;
  linesOfCode: number;
  unusedDependencyCount: number;
  dockerImageSizeMb: number | null;
  hasDockerfile: boolean;
  lastUsedDate: Date | null;
  lastScanAt: Date | null;
  isArchived: boolean;
  branches: { name: string; lastCommitDate: Date | null }[];
};

export function toRepoRow(r: PrismaRepoListItem): RepoRow {
  return {
    id: r.id,
    name: r.name,
    fullName: r.fullName,
    url: r.url,
    organization: r.organization.githubLogin,
    organizationName: r.organization.name,
    primaryTechnology: r.primaryTechnology,
    linesOfCode: r.linesOfCode,
    unusedDependencyCount: r.unusedDependencyCount,
    dockerImageSizeMb: r.dockerImageSizeMb,
    hasDockerfile: r.hasDockerfile,
    lastUsedDate: r.lastUsedDate?.toISOString() ?? null,
    lastScanAt: r.lastScanAt?.toISOString() ?? null,
    isArchived: r.isArchived,
    latestBranches: r.branches.map((b) => ({
      name: b.name,
      lastCommitDate: b.lastCommitDate?.toISOString() ?? null,
    })),
  };
}
