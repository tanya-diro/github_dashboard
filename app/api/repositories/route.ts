import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getDefaultOrganizationId } from "@/lib/org";
import { listRepositoriesForOrg } from "@/repositories/repository.repository";

export async function GET(req: Request) {
  const unauthorized = await requireApiAuth();
  if (unauthorized) return unauthorized;

  const orgId = await getDefaultOrganizationId();
  if (!orgId) {
    return NextResponse.json({ items: [], total: 0, page: 1, pageSize: 20 });
  }

  const { searchParams } = new URL(req.url);
  const act = searchParams.get("activity");
  const docker = searchParams.get("docker");
  const deps = searchParams.get("deps");
  const result = await listRepositoriesForOrg(orgId, {
    search: searchParams.get("q") ?? undefined,
    technology: searchParams.get("technology") === "all" ? undefined : searchParams.get("technology") ?? undefined,
    activity: act === "active" || act === "stale" ? act : undefined,
    docker: docker === "yes" || docker === "no" ? docker : undefined,
    deps: deps === "unused" || deps === "clean" ? deps : undefined,
    page: searchParams.get("page") ? parseInt(searchParams.get("page")!, 10) : 1,
    pageSize: searchParams.get("pageSize") ? parseInt(searchParams.get("pageSize")!, 10) : 20,
    sortBy: (searchParams.get("sortBy") as "name" | "linesOfCode" | "lastUsedDate" | "dockerImageSizeMb" | "unusedDependencyCount") ?? "name",
    sortDir: (searchParams.get("sortDir") as "asc" | "desc") ?? "asc",
  });

  return NextResponse.json({
    ...result,
    items: result.items.map(serializeRepo),
  });
}

function serializeRepo(r: {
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
}) {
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
