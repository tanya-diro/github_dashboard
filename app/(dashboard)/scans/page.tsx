import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getDefaultOrganizationId } from "@/lib/org";

export const dynamic = "force-dynamic";

export default async function ScansPage() {
  const orgId = await getDefaultOrganizationId();
  const items = orgId
    ? await prisma.scanRun.findMany({
        where: { organizationId: orgId },
        orderBy: { startedAt: "desc" },
        take: 40,
      })
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Scan history</h1>
        <p className="mt-1 text-sm text-slate-500">Recent ingestion runs for the default organization.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Runs</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500">No scans recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((s) => (
                <li key={s.id} className="flex flex-col gap-1 py-3 text-sm md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-medium">{s.status}</p>
                    <p className="text-xs text-slate-500">
                      Started {format(s.startedAt, "PPpp")}
                      {s.completedAt ? ` · Completed ${format(s.completedAt, "PPpp")}` : ""}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {(s.summaryJson as { repositoriesProcessed?: number } | null)?.repositoriesProcessed != null
                      ? `${(s.summaryJson as { repositoriesProcessed: number }).repositoriesProcessed} repos`
                      : JSON.stringify(s.summaryJson)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
