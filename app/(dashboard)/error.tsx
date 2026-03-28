"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[dashboard]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg space-y-4 py-12">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">Something went wrong</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        A server error occurred while loading this page. On Vercel, open the deployment → <strong>Logs</strong> and look
        for <code className="rounded bg-slate-100 px-1 font-mono text-xs dark:bg-slate-800">Prisma</code> or{" "}
        <code className="rounded bg-slate-100 px-1 font-mono text-xs dark:bg-slate-800">DATABASE_URL</code>.
      </p>
      {error.digest ? (
        <p className="text-xs text-slate-500">
          Digest: <span className="font-mono">{error.digest}</span>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => reset()}>
          Try again
        </Button>
        <Link
          href="/system/database-required"
          className="inline-flex h-10 items-center px-4 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Database setup checklist
        </Link>
        <Link
          href="/login"
          className="inline-flex h-10 items-center px-4 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
