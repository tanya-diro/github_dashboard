"use client";

import {
  flexRender,
  getCoreRowModel,
  type ColumnDef,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadges } from "@/components/repositories/status-badges";
import type { RepoTableInitialFilters } from "@/lib/repo-table-filters";
import { cn } from "@/lib/utils";

export type RepoRow = {
  id: string;
  name: string;
  fullName: string;
  url: string;
  organization: string;
  organizationName: string;
  primaryTechnology: string | null;
  linesOfCode: number;
  unusedDependencyCount: number;
  dockerImageSizeMb: number | null;
  hasDockerfile: boolean;
  lastUsedDate: string | null;
  lastScanAt: string | null;
  isArchived: boolean;
  latestBranches: { name: string; lastCommitDate: string | null }[];
};

export function RepoDataTable({
  initialData,
  initialTotal,
  technologies,
  initialFilters,
}: {
  initialData: RepoRow[];
  initialTotal: number;
  technologies: string[];
  initialFilters?: RepoTableInitialFilters;
}) {
  const f = initialFilters;
  const [data, setData] = useState<RepoRow[]>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(f?.q ?? "");
  const [technology, setTechnology] = useState(f?.technology ?? "all");
  const [activity, setActivity] = useState<"all" | "active" | "stale">(f?.activity ?? "all");
  const [docker, setDocker] = useState<"any" | "yes" | "no">(f?.docker ?? "any");
  const [deps, setDeps] = useState<"any" | "unused" | "clean">(f?.deps ?? "any");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(initialTotal);
  const [pageSize] = useState(20);
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const skipFirstSort = useRef(true);

  const columns = useMemo<ColumnDef<RepoRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Repository",
        cell: ({ row }) => (
          <div>
            <Link
              href={`/repositories/${row.original.id}`}
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {row.original.name}
            </Link>
            <p className="text-xs text-slate-500">{row.original.fullName}</p>
          </div>
        ),
      },
      {
        accessorKey: "organization",
        header: "Organization",
      },
      {
        accessorKey: "primaryTechnology",
        header: "Primary tech",
        cell: ({ getValue }) => (getValue() as string | null) ?? "—",
      },
      {
        accessorKey: "linesOfCode",
        header: "LOC",
        cell: ({ getValue }) => Number(getValue()).toLocaleString(),
      },
      {
        accessorKey: "unusedDependencyCount",
        header: "Unused deps",
      },
      {
        accessorKey: "dockerImageSizeMb",
        header: "Docker (MB)",
        cell: ({ getValue }) => {
          const v = getValue() as number | null;
          return v != null ? v.toFixed(1) : "—";
        },
      },
      {
        accessorKey: "lastUsedDate",
        header: "Last used",
        cell: ({ getValue }) => {
          const v = getValue() as string | null;
          return v ? format(new Date(v), "MMM d, yyyy") : "—";
        },
      },
      {
        id: "branches",
        header: "Latest branches",
        cell: ({ row }) => (
          <ul className="text-xs text-slate-600 dark:text-slate-300">
            {row.original.latestBranches.map((b) => (
              <li key={b.name}>
                <span className="font-mono">{b.name}</span>
              </li>
            ))}
          </ul>
        ),
        enableSorting: false,
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadges
            lastUsedDate={row.original.lastUsedDate}
            hasDockerfile={row.original.hasDockerfile}
            dockerImageSizeMb={row.original.dockerImageSizeMb}
            unusedDependencyCount={row.original.unusedDependencyCount}
          />
        ),
        enableSorting: false,
      },
    ],
    [],
  );

  const fetchPage = useCallback(
    async (nextPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const sort = sorting[0];
        const params = new URLSearchParams({
          page: String(nextPage),
          pageSize: String(pageSize),
          q,
          technology,
          activity,
          docker,
          deps,
          sortBy: sort?.id && sort.id !== "branches" && sort.id !== "status" ? sort.id : "name",
          sortDir: sort?.desc ? "desc" : "asc",
        });
        const res = await fetch(`/api/repositories?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load repositories");
        const json = await res.json();
        setData(json.items);
        setTotal(json.total);
        setPage(json.page);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error");
      } finally {
        setLoading(false);
      }
    },
    [activity, deps, docker, pageSize, q, sorting, technology],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
  });

  useEffect(() => {
    if (skipFirstSort.current) {
      skipFirstSort.current = false;
      return;
    }
    void fetchPage(1);
  }, [sorting, fetchPage]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-500">Search</label>
            <Input
              placeholder="Name or full name"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void fetchPage(1)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Technology</label>
            <select
              className="mt-1 flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              value={technology}
              onChange={(e) => setTechnology(e.target.value)}
            >
              <option value="all">All</option>
              {technologies.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Activity</label>
            <select
              className="mt-1 flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              value={activity}
              onChange={(e) => setActivity(e.target.value as typeof activity)}
            >
              <option value="all">All</option>
              <option value="active">Active (30d)</option>
              <option value="stale">Stale</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Docker</label>
            <select
              className="mt-1 flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              value={docker}
              onChange={(e) => setDocker(e.target.value as typeof docker)}
            >
              <option value="any">Any</option>
              <option value="yes">Has Dockerfile</option>
              <option value="no">No Docker</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Dependencies</label>
            <select
              className="mt-1 flex h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              value={deps}
              onChange={(e) => setDeps(e.target.value as typeof deps)}
            >
              <option value="any">Any</option>
              <option value="unused">Unused found</option>
              <option value="clean">Clean</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={() => void fetchPage(1)} disabled={loading}>
            Apply
          </Button>
          <a
            href={`/api/repositories/export?${new URLSearchParams({ q, technology, activity, docker, deps }).toString()}`}
          >
            <Button type="button" variant="ghost">
              Export CSV
            </Button>
          </a>
        </div>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th key={h.id} className="border-b border-slate-200 px-3 py-2 dark:border-slate-800">
                    {h.isPlaceholder ? null : (
                      <button
                        type="button"
                        className={cn(
                          "inline-flex items-center gap-1",
                          h.column.getCanSort() ? "cursor-pointer select-none" : "",
                        )}
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {h.column.getIsSorted() === "asc" ? "↑" : h.column.getIsSorted() === "desc" ? "↓" : null}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-10 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-10 text-center text-slate-500">
                  No repositories match these filters.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100 dark:border-slate-800">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="align-top px-3 py-3 text-slate-700 dark:text-slate-200">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
        <span>
          Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} repos
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => void fetchPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page >= Math.ceil(total / pageSize) || loading}
            onClick={() => void fetchPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
