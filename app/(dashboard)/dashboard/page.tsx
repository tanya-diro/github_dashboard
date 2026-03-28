import { format } from "date-fns";
import { ScanButton } from "@/components/dashboard/scan-button";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { TechBarChart } from "@/components/dashboard/tech-bar";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardPageData } from "@/lib/data/dashboard";
import { getDefaultOrganizationId } from "@/lib/org";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const orgId = await getDefaultOrganizationId();
  const data = await getDashboardPageData(orgId);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Organization health, usage, and dependency signals across repositories.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Last repository scan:{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {data.lastScanAt ? format(data.lastScanAt, "PPpp") : "Never"}
            </span>
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          <Link href="/repositories">
            <Button variant="secondary">View repositories</Button>
          </Link>
          <Link href="/repositories?deps=unused">
            <Button variant="secondary">Unused dependency repos</Button>
          </Link>
          <ScanButton />
        </div>
      </div>

      <SummaryCards data={data.aggregates} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Scan trend</CardTitle>
            <p className="text-sm text-slate-500">Repositories processed per completed scan</p>
          </CardHeader>
          <CardContent>
            <TrendChart data={data.trend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Primary languages</CardTitle>
            <p className="text-sm text-slate-500">Repositories by detected primary language</p>
          </CardHeader>
          <CardContent>
            <TechBarChart data={data.technologies} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stale inventory</CardTitle>
          <p className="text-sm text-slate-500">
            Repositories with no meaningful activity before the threshold (based on last used date).
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 p-4 dark:border-slate-800">
            <p className="text-xs font-medium uppercase text-slate-500">&gt; 30 days</p>
            <p className="mt-2 text-2xl font-semibold">{data.staleHighlight.olderThan30}</p>
          </div>
          <div className="rounded-lg border border-slate-100 p-4 dark:border-slate-800">
            <p className="text-xs font-medium uppercase text-slate-500">&gt; 60 days</p>
            <p className="mt-2 text-2xl font-semibold">{data.staleHighlight.olderThan60}</p>
          </div>
          <div className="rounded-lg border border-slate-100 p-4 dark:border-slate-800">
            <p className="text-xs font-medium uppercase text-slate-500">&gt; 90 days</p>
            <p className="mt-2 text-2xl font-semibold">{data.staleHighlight.olderThan90}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
