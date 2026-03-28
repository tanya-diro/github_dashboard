import type { DependencyAnalysisResult } from "@/types/analysis";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function analyzeMavenDependencies(repoRoot?: string): Promise<DependencyAnalysisResult> {
  const enabled = process.env.MAVEN_DEPENDENCY_ANALYZE === "true";
  const pom = repoRoot ? `${repoRoot.replace(/\/$/, "")}/pom.xml` : "";
  if (!enabled || !repoRoot || !existsSync(pom)) {
    return {
      ecosystem: "maven",
      findings: [],
      raw: { note: "Set MAVEN_DEPENDENCY_ANALYZE=true and provide a cloned repo path to run mvn dependency:analyze." },
      source: "mock",
    };
  }
  try {
    await execFileAsync("mvn", ["-q", "dependency:analyze"], {
      timeout: 300_000,
      cwd: repoRoot,
    });
    return {
      ecosystem: "maven",
      findings: [],
      raw: { note: "Hook stdout/XML parser to populate findings." },
      source: "mvn",
    };
  } catch {
    return {
      ecosystem: "maven",
      findings: [],
      source: "mock",
    };
  }
}
