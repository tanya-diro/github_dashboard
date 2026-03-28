import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getGithubOrg, isGithubMockMode } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const mock = isGithubMockMode();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Environment-driven configuration (read-only view).</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>GitHub integration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            <span className="font-medium">Mode:</span>{" "}
            {mock ? (
              <span className="text-amber-700 dark:text-amber-300">Mock data (no token or GITHUB_USE_MOCK=true)</span>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-300">Live GitHub API</span>
            )}
          </p>
          <p>
            <span className="font-medium">Organization:</span>{" "}
            <code className="rounded bg-slate-100 px-1 dark:bg-slate-900">{getGithubOrg()}</code>
          </p>
          <ol className="list-decimal space-y-2 pl-5 text-slate-600 dark:text-slate-400">
            <li>
              Put a PAT in <code className="font-mono">GITHUB_TOKEN</code> (never commit it). Scopes:{" "}
              <code className="font-mono">repo</code>, <code className="font-mono">read:org</code>,{" "}
              <code className="font-mono">read:actions</code>, and{" "}
              <code className="font-mono">read:packages</code> if you want GHCR image sizes from GitHub Packages.
            </li>
            <li>
              Set <code className="font-mono">GITHUB_ORG</code> to your org&apos;s GitHub login (slug in the URL), not{" "}
              <code className="font-mono">demo-org</code>.
            </li>
            <li>
              Remove or set <code className="font-mono">GITHUB_USE_MOCK=false</code> if you had mock forced on.
            </li>
            <li>
              <strong>Restart</strong> <code className="font-mono">npm run dev</code> so Next.js reloads env.
            </li>
            <li>
              On <strong>Overview</strong>, click <strong>Scan now</strong> — the database is only replaced/updated when
              a scan runs; seed data stays until then.
            </li>
            <li>
              Live <strong>Scan now</strong> calls the org repository list, then per repo:{" "}
              <code className="font-mono">languages</code>, a <code className="font-mono">Dockerfile</code> contents
              check, and (unless disabled) GitHub Packages to match a <strong>GHCR</strong> container named like the
              repository for compressed image size. Add <code className="font-mono">read:packages</code> on the token for
              private packages. Set <code className="font-mono">GITHUB_FETCH_DOCKER_METADATA=false</code> to skip all
              Docker calls, or <code className="font-mono">GITHUB_FETCH_PACKAGE_IMAGE_SIZE=false</code> for Dockerfile
              only. <strong>Last used</strong> uses <code className="font-mono">pushed_at</code> /{" "}
              <code className="font-mono">updated_at</code> from the list. Branches, workflows, and dependency analysis
              are not fetched. Use <code className="font-mono">GITHUB_SCAN_REPO_DELAY_MS</code> on large orgs.
            </li>
          </ol>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Authentication</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-500">
          Replace the cookie-based placeholder with SSO or your IdP. Password is controlled by{" "}
          <code className="font-mono">INTERNAL_DASHBOARD_PASSWORD</code>; rotate{" "}
          <code className="font-mono">INTERNAL_SESSION_SECRET</code> for production.
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Scheduled scans</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-500">
          Call <code className="font-mono">GET /api/cron/scan</code> with header{" "}
          <code className="font-mono">x-cron-secret: $CRON_SECRET</code> from your scheduler (GitHub Actions, cron,
          Kubernetes CronJob).
        </CardContent>
      </Card>
    </div>
  );
}
