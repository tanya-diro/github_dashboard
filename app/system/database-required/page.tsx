import Link from "next/link";

export const dynamic = "force-dynamic";

export default function DatabaseRequiredPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-12">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
        Database connection is not configured
      </h1>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
        This app needs a PostgreSQL <code className="rounded bg-slate-100 px-1 font-mono text-xs dark:bg-slate-800">DATABASE_URL</code>{" "}
        at runtime. The generic &quot;Application error&quot; / digest you may have seen usually means this variable is
        missing or the database is unreachable.
      </p>
      <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-400">
        <li>
          <strong>Vercel:</strong> Project → Settings → Environment Variables → add{" "}
          <code className="font-mono text-xs">DATABASE_URL</code> (your hosted Postgres URL). Enable{" "}
          <strong>Production</strong> (and Preview if you use it).
        </li>
        <li>
          Click <strong>Redeploy</strong> on the latest deployment so serverless functions receive the new value.
        </li>
        <li>
          Run <code className="font-mono text-xs">npx prisma db push</code> once against that database (from your machine
          with the same URL) to create tables.
        </li>
      </ol>
      <p className="mt-6 text-sm text-slate-500">
        After fixing env vars, open the{" "}
        <Link href="/dashboard" className="font-medium text-indigo-600 underline dark:text-indigo-400">
          dashboard
        </Link>{" "}
        again. If you are not signed in, you will be redirected to login first.
      </p>
    </div>
  );
}
