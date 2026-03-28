import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export interface SummaryAggregates {
  totalRepos: number;
  totalLinesOfCode: number;
  reposWithUnusedDeps: number;
  avgDockerMb: number | null;
  active: number;
  stale: number;
}

export function SummaryCards({
  data,
  loading,
}: {
  data: SummaryAggregates | null;
  loading?: boolean;
}) {
  const cards: { label: string; value: string; hint?: string; href?: string }[] = data
    ? [
        { label: "Repositories", value: String(data.totalRepos), href: "/repositories" },
        { label: "Total lines of code", value: data.totalLinesOfCode.toLocaleString() },
        {
          label: "With unused dependencies",
          value: String(data.reposWithUnusedDeps),
          href: "/repositories?deps=unused",
          hint: "Open repository list filtered to unused dependency findings",
        },
        {
          label: "Avg Docker image (MB)",
          value: data.avgDockerMb != null ? data.avgDockerMb.toFixed(1) : "—",
        },
        { label: "Active (30d)", value: String(data.active), href: "/repositories?activity=active" },
        { label: "Stale", value: String(data.stale), href: "/repositories?activity=stale" },
      ]
    : [];

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="h-28 animate-pulse bg-slate-100 dark:bg-slate-900" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-slate-500">
          No organization data yet. Run a scan or seed the database.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((c) => (
        <Card key={c.label}>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {c.label}
            </p>
            {c.href ? (
              <Link
                href={c.href}
                className="mt-2 block rounded-md outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:ring-offset-slate-950"
              >
                <span className="text-2xl font-semibold text-slate-900 underline decoration-slate-300 decoration-1 underline-offset-2 transition-colors hover:text-indigo-600 hover:decoration-indigo-400 dark:text-slate-50 dark:decoration-slate-600 dark:hover:text-indigo-400 dark:hover:decoration-indigo-500">
                  {c.value}
                </span>
              </Link>
            ) : (
              <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-50">{c.value}</p>
            )}
            {c.hint ? <p className="mt-1 text-xs text-slate-500">{c.hint}</p> : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
