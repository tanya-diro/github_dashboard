import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { getDashboardAggregates } from "@/repositories/repository.repository";

export async function getDashboardPageData(organizationId: string | null) {
  if (!organizationId) {
    return {
      aggregates: null as Awaited<ReturnType<typeof getDashboardAggregates>> | null,
      trend: [] as { date: string; repos: number | null }[],
      technologies: [] as { name: string; count: number }[],
      staleHighlight: { olderThan30: 0, olderThan60: 0, olderThan90: 0 },
      lastScanAt: null as Date | null,
    };
  }

  const aggregates = await getDashboardAggregates(organizationId);

  const scans = await prisma.scanRun.findMany({
    where: { organizationId, status: "COMPLETED" },
    orderBy: { startedAt: "desc" },
    take: 14,
    select: { startedAt: true, summaryJson: true },
  });

  const trend = scans
    .reverse()
    .map((s) => ({
      date: s.startedAt.toISOString().slice(0, 10),
      repos: (s.summaryJson as { repositoriesProcessed?: number } | null)?.repositoriesProcessed ?? null,
    }))
    .filter((t) => t.repos != null);

  const techRows = await prisma.repository.groupBy({
    by: ["primaryTechnology"],
    where: { organizationId, primaryTechnology: { not: null } },
    _count: { id: true },
  });

  const technologies = techRows
    .filter((t) => t.primaryTechnology)
    .map((t) => ({ name: t.primaryTechnology!, count: t._count.id }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const now = new Date();
  const d30 = subDays(now, 30);
  const d60 = subDays(now, 60);
  const d90 = subDays(now, 90);

  const allRepos = await prisma.repository.findMany({
    where: { organizationId },
    select: { lastUsedDate: true },
  });

  let b30 = 0,
    b60 = 0,
    b90 = 0;
  for (const r of allRepos) {
    const lu = r.lastUsedDate;
    if (!lu || lu < d30) b30++;
    if (!lu || lu < d60) b60++;
    if (!lu || lu < d90) b90++;
  }

  const lastRepoScan = await prisma.repository.findFirst({
    where: { organizationId, lastScanAt: { not: null } },
    orderBy: { lastScanAt: "desc" },
    select: { lastScanAt: true },
  });

  return {
    aggregates,
    trend,
    technologies,
    staleHighlight: { olderThan30: b30, olderThan60: b60, olderThan90: b90 },
    lastScanAt: lastRepoScan?.lastScanAt ?? null,
  };
}
