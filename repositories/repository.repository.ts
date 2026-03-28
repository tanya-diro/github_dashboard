import type { Prisma, RepoVisibility } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface RepositoryListFilters {
  search?: string;
  technology?: string;
  activity?: "active" | "stale";
  docker?: "yes" | "no";
  deps?: "unused" | "clean";
  page?: number;
  pageSize?: number;
  sortBy?: "name" | "linesOfCode" | "lastUsedDate" | "dockerImageSizeMb" | "unusedDependencyCount";
  sortDir?: "asc" | "desc";
}

function staleCutoff() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d;
}

export async function listRepositoriesForOrg(organizationId: string, filters: RepositoryListFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, filters.pageSize ?? 20));
  const parts: Prisma.RepositoryWhereInput[] = [{ organizationId }];

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    parts.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { fullName: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (filters.technology && filters.technology !== "all") {
    parts.push({ primaryTechnology: filters.technology });
  }
  if (filters.activity === "active") {
    parts.push({ lastUsedDate: { gte: staleCutoff() } });
  } else if (filters.activity === "stale") {
    parts.push({
      OR: [{ lastUsedDate: { lt: staleCutoff() } }, { lastUsedDate: null }],
    });
  }
  if (filters.docker === "yes") {
    parts.push({ hasDockerfile: true });
  } else if (filters.docker === "no") {
    parts.push({ hasDockerfile: false });
  }
  if (filters.deps === "unused") {
    parts.push({ unusedDependencyCount: { gt: 0 } });
  } else if (filters.deps === "clean") {
    parts.push({ unusedDependencyCount: 0 });
  }

  const where: Prisma.RepositoryWhereInput = parts.length === 1 ? parts[0]! : { AND: parts };

  const sortBy = filters.sortBy ?? "name";
  const sortDir = filters.sortDir ?? "asc";
  const orderBy: Prisma.RepositoryOrderByWithRelationInput =
    sortBy === "name"
      ? { name: sortDir }
      : sortBy === "linesOfCode"
        ? { linesOfCode: sortDir }
        : sortBy === "lastUsedDate"
          ? { lastUsedDate: sortDir }
          : sortBy === "dockerImageSizeMb"
            ? { dockerImageSizeMb: sortDir }
            : { unusedDependencyCount: sortDir };

  const [items, total] = await Promise.all([
    prisma.repository.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        branches: { orderBy: { lastCommitDate: "desc" }, take: 3 },
        organization: true,
      },
    }),
    prisma.repository.count({ where }),
  ]);

  return { items, total, page, pageSize };
}

export async function getRepositoryDetail(id: string) {
  return prisma.repository.findUnique({
    where: { id },
    include: {
      organization: true,
      branches: { orderBy: { lastCommitDate: "desc" } },
      technologyProfile: true,
      dependencyFindings: { orderBy: { name: "asc" } },
      dockerImages: true,
      activities: { orderBy: { eventDate: "desc" }, take: 50 },
    },
  });
}

export async function getDashboardAggregates(organizationId: string) {
  const repos = await prisma.repository.findMany({
    where: { organizationId },
    select: {
      linesOfCode: true,
      unusedDependencyCount: true,
      dockerImageSizeMb: true,
      hasDockerfile: true,
      lastUsedDate: true,
    },
  });
  const staleBefore = staleCutoff();
  let active = 0;
  let stale = 0;
  let totalLoc = 0;
  let withUnused = 0;
  let dockerSum = 0;
  let dockerCount = 0;
  for (const r of repos) {
    totalLoc += r.linesOfCode;
    if (r.unusedDependencyCount > 0) withUnused++;
    if (r.dockerImageSizeMb != null) {
      dockerSum += r.dockerImageSizeMb;
      dockerCount++;
    }
    if (r.lastUsedDate && r.lastUsedDate >= staleBefore) active++;
    else stale++;
  }
  return {
    totalRepos: repos.length,
    totalLinesOfCode: totalLoc,
    reposWithUnusedDeps: withUnused,
    avgDockerMb: dockerCount ? Math.round((dockerSum / dockerCount) * 100) / 100 : null,
    active,
    stale,
  };
}

export function mapGithubVisibility(v: string): RepoVisibility {
  if (v === "public") return "PUBLIC";
  if (v === "internal") return "INTERNAL";
  return "PRIVATE";
}
