import { Badge } from "@/components/ui/badge";
import { computeRepoStatusFlags } from "@/lib/status";

export function StatusBadges(props: {
  lastUsedDate: string | null;
  hasDockerfile: boolean;
  dockerImageSizeMb: number | null;
  unusedDependencyCount: number;
}) {
  const f = computeRepoStatusFlags(props);
  return (
    <div className="flex flex-wrap gap-1">
      <Badge variant={f.activity === "active" ? "success" : "warning"}>
        {f.activity === "active" ? "Active" : "Stale"}
      </Badge>
      {f.noDocker ? <Badge variant="muted">No Docker</Badge> : null}
      {f.unusedDeps ? <Badge variant="danger">Unused deps</Badge> : null}
      {f.staleTier !== "ok" ? (
        <Badge variant="info">{f.staleTier === "90" ? "90d+" : `${f.staleTier}d+`} idle</Badge>
      ) : null}
    </div>
  );
}
