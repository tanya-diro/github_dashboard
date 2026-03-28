export type Ecosystem = "node" | "maven" | "gradle" | "python" | "go" | "rust" | "unknown";

export function detectEcosystem(manifestFiles: string[]): Ecosystem {
  if (manifestFiles.some((m) => m === "package.json" || m.endsWith("/package.json"))) return "node";
  if (manifestFiles.some((m) => m === "pom.xml" || m.endsWith("/pom.xml"))) return "maven";
  if (manifestFiles.some((m) => m.includes("build.gradle"))) return "gradle";
  if (
    manifestFiles.some(
      (m) => m === "requirements.txt" || m === "pyproject.toml" || m.endsWith("/pyproject.toml"),
    )
  )
    return "python";
  if (manifestFiles.some((m) => m === "go.mod")) return "go";
  if (manifestFiles.some((m) => m === "Cargo.toml")) return "rust";
  return "unknown";
}
