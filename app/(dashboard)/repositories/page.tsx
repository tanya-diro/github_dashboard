import { RepoDataTable } from "@/components/repositories/repo-data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScanButton } from "@/components/dashboard/scan-button";
import { getDefaultOrganizationId } from "@/lib/org";
import {
  parseRepoTableSearchParams,
  repoTableFiltersToListQuery,
} from "@/lib/repo-table-filters";
import { prisma } from "@/lib/prisma";
import { listRepositoriesForOrg } from "@/repositories/repository.repository";
import { toRepoRow } from "@/lib/repo-row";

export const dynamic = "force-dynamic";

export default async function RepositoriesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const orgId = await getDefaultOrganizationId();
  const initialFilters = parseRepoTableSearchParams(searchParams);
  const listQuery = repoTableFiltersToListQuery(initialFilters);

  if (!orgId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Repositories</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-500">
          No organization found. Seed the database or run a scan after configuring{" "}
          <code className="rounded bg-slate-100 px-1 dark:bg-slate-900">DATABASE_URL</code>.
        </CardContent>
      </Card>
    );
  }

  const { items, total } = await listRepositoriesForOrg(orgId, {
    page: 1,
    pageSize: 20,
    sortBy: "name",
    sortDir: "asc",
    ...listQuery,
  });

  const techRows = await prisma.repository.groupBy({
    by: ["primaryTechnology"],
    where: { organizationId: orgId, primaryTechnology: { not: null } },
    _count: { id: true },
  });
  const technologies = techRows
    .map((t) => t.primaryTechnology)
    .filter((t): t is string => Boolean(t))
    .sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Repositories</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, and drill into dependency and Docker posture per repository.
          </p>
        </div>
        <ScanButton />
      </div>
      <RepoDataTable
        initialData={items.map(toRepoRow)}
        initialTotal={total}
        technologies={technologies}
        initialFilters={initialFilters}
      />
    </div>
  );
}
