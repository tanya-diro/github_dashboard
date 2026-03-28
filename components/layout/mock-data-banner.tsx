import Link from "next/link";
import { getGithubOrg, isGithubMockMode } from "@/lib/config";

export function MockDataBanner() {
  if (!isGithubMockMode()) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <p className="font-medium">Mock / demo data mode</p>
      <p className="mt-1 text-amber-900/90 dark:text-amber-100/80">
        The dashboard reads from the database, which was filled with sample repos for{" "}
        <code className="rounded bg-amber-100/80 px-1 font-mono text-xs dark:bg-amber-900/50">
          {getGithubOrg()}
        </code>
        . To load your real organization, set{" "}
        <code className="font-mono text-xs">GITHUB_TOKEN</code> (PAT) and{" "}
        <code className="font-mono text-xs">GITHUB_ORG</code> in{" "}
        <code className="font-mono text-xs">.env</code>, restart{" "}
        <code className="font-mono text-xs">npm run dev</code>, then use{" "}
        <strong>Scan now</strong> on the overview. See{" "}
        <Link href="/settings" className="font-medium underline underline-offset-2">
          Settings
        </Link>{" "}
        for details.
      </p>
    </div>
  );
}
