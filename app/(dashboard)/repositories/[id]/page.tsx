import { format } from "date-fns";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadges } from "@/components/repositories/status-badges";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes } from "@/lib/utils";
import { getRepositoryDetail } from "@/repositories/repository.repository";

export const dynamic = "force-dynamic";

export default async function RepositoryDetailPage({ params }: { params: { id: string } }) {
  const repo = await getRepositoryDetail(params.id);
  if (!repo) notFound();

  const profile = repo.technologyProfile;
  const languages = (profile?.languagesJson as { name: string; percentage: number; bytes: number }[]) ?? [];
  const frameworks = (profile?.frameworksJson as string[]) ?? [];
  const packageManagers = (profile?.packageManagersJson as string[]) ?? [];
  const infra = (profile?.infraJson as string[]) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/repositories" className="text-sm text-indigo-600 hover:underline dark:text-indigo-400">
          ← Back to repositories
        </Link>
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{repo.name}</h1>
            <p className="text-sm text-slate-500">{repo.fullName}</p>
            <a
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open on GitHub
            </a>
          </div>
          <StatusBadges
            lastUsedDate={repo.lastUsedDate?.toISOString() ?? null}
            hasDockerfile={repo.hasDockerfile}
            dockerImageSizeMb={repo.dockerImageSizeMb}
            unusedDependencyCount={repo.unusedDependencyCount}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Lines of code</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{repo.linesOfCode.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Unused dependencies</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{repo.unusedDependencyCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Last used</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">
              {repo.lastUsedDate ? format(repo.lastUsedDate, "PPpp") : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Last scan: {repo.lastScanAt ? format(repo.lastScanAt, "PPpp") : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Technology profile</CardTitle>
          <p className="text-sm text-slate-500">Languages, manifests, and inferred tooling</p>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase text-slate-500">Languages</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {languages.map((l) => (
                <li key={l.name} className="flex justify-between gap-4">
                  <span>{l.name}</span>
                  <span className="text-slate-500">{l.percentage}%</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500">Frameworks</h3>
              <div className="mt-2 flex flex-wrap gap-1">
                {frameworks.length ? frameworks.map((f) => <Badge key={f}>{f}</Badge>) : <span className="text-sm">—</span>}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500">Package managers</h3>
              <div className="mt-2 flex flex-wrap gap-1">
                {packageManagers.length ? (
                  packageManagers.map((f) => <Badge key={f}>{f}</Badge>)
                ) : (
                  <span className="text-sm">—</span>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase text-slate-500">Infra</h3>
              <div className="mt-2 flex flex-wrap gap-1">
                {infra.length ? infra.map((f) => <Badge key={f}>{f}</Badge>) : <span className="text-sm">—</span>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Unused dependency findings</CardTitle>
        </CardHeader>
        <CardContent>
          {repo.dependencyFindings.filter((d) => d.isUnused).length === 0 ? (
            <p className="text-sm text-slate-500">No unused dependencies recorded for this scan.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {repo.dependencyFindings
                .filter((d) => d.isUnused)
                .map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <span className="font-mono">{d.name}</span>
                    <span className="text-slate-500">
                      {d.ecosystem}
                      {d.version ? ` @ ${d.version}` : ""}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Branches</CardTitle>
            <p className="text-sm text-slate-500">Latest commits (top branches from last scan)</p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {repo.branches.map((b) => (
                <li key={b.id} className="flex justify-between gap-2">
                  <span className="font-mono">{b.name}</span>
                  <span className="text-slate-500">
                    {b.lastCommitDate ? format(b.lastCommitDate, "MMM d, yyyy") : "—"}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Docker</CardTitle>
          </CardHeader>
          <CardContent>
            {repo.dockerImages.length === 0 ? (
              <p className="text-sm text-slate-500">No Docker image metadata captured.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {repo.dockerImages.map((d) => (
                  <li key={d.id} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                    <p className="font-mono text-xs">
                      {d.imageName}:{d.tag}
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      Size: {d.sizeBytes != null ? formatBytes(d.sizeBytes) : "—"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Last pushed: {d.lastPushedAt ? format(d.lastPushedAt, "PP") : "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activity history</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {repo.activities.length === 0 ? (
              <li className="text-slate-500">No activity records stored.</li>
            ) : (
              repo.activities.map((a) => (
                <li key={a.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-50 py-2 last:border-0 dark:border-slate-900">
                  <span className="font-medium">{a.type}</span>
                  <span className="text-slate-500">{a.source}</span>
                  <span className="w-full text-xs text-slate-400 md:w-auto">
                    {format(a.eventDate, "PPpp")}
                  </span>
                </li>
              ))
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
