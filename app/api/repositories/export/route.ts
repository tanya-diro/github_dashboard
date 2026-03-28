import { requireApiAuth } from "@/lib/api-auth";
import { getDefaultOrganizationId } from "@/lib/org";
import { listRepositoriesForOrg } from "@/repositories/repository.repository";

export async function GET(req: Request) {
  const unauthorized = await requireApiAuth();
  if (unauthorized) return unauthorized;

  const orgId = await getDefaultOrganizationId();
  if (!orgId) {
    return new Response("No data", {
      headers: { "Content-Type": "text/csv; charset=utf-8" },
    });
  }

  const { searchParams } = new URL(req.url);
  const act = searchParams.get("activity");
  const docker = searchParams.get("docker");
  const deps = searchParams.get("deps");
  const { items } = await listRepositoriesForOrg(orgId, {
    search: searchParams.get("q") ?? undefined,
    technology: searchParams.get("technology") === "all" ? undefined : searchParams.get("technology") ?? undefined,
    activity: act === "active" || act === "stale" ? act : undefined,
    docker: docker === "yes" || docker === "no" ? docker : undefined,
    deps: deps === "unused" || deps === "clean" ? deps : undefined,
    page: 1,
    pageSize: 10_000,
    sortBy: "name",
    sortDir: "asc",
  });

  const headers = [
    "name",
    "fullName",
    "organization",
    "primaryTechnology",
    "linesOfCode",
    "unusedDependencyCount",
    "dockerImageSizeMb",
    "hasDockerfile",
    "lastUsedDate",
    "branches",
    "lastScanAt",
  ];
  const escape = (v: string | number | boolean | null | undefined) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const lines = [headers.join(",")];
  for (const r of items) {
    const orgLogin = r.organization.githubLogin;
    const branchNames = r.branches.map((b) => b.name).join(";");
    lines.push(
      [
        escape(r.name),
        escape(r.fullName),
        escape(orgLogin),
        escape(r.primaryTechnology),
        escape(r.linesOfCode),
        escape(r.unusedDependencyCount),
        escape(r.dockerImageSizeMb),
        escape(r.hasDockerfile),
        escape(r.lastUsedDate?.toISOString() ?? ""),
        escape(branchNames),
        escape(r.lastScanAt?.toISOString() ?? ""),
      ].join(","),
    );
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="repositories.csv"',
    },
  });
}
