import type { DependencyAnalysisResult, DependencyFindingDTO } from "@/types/analysis";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function analyzeNodeDependencies(repoPath?: string): Promise<DependencyAnalysisResult> {
  if (!repoPath) {
    return {
      ecosystem: "node",
      findings: mockNodeFindings(),
      source: "mock",
    };
  }
  try {
    const { stdout } = await execFileAsync(
      "npx",
      ["--yes", "depcheck", "--json", repoPath],
      { timeout: 120_000, maxBuffer: 10 * 1024 * 1024 },
    );
    const parsed = JSON.parse(stdout) as { dependencies?: string[]; devDependencies?: string[] };
    const findings: DependencyFindingDTO[] = [
      ...(parsed.dependencies ?? []).map((name) => ({
        name,
        ecosystem: "node",
        status: "unused",
        isUnused: true,
        scope: "dependencies",
      })),
      ...(parsed.devDependencies ?? []).map((name) => ({
        name,
        ecosystem: "node",
        status: "unused",
        isUnused: true,
        scope: "devDependencies",
      })),
    ];
    return { ecosystem: "node", findings, raw: parsed, source: "depcheck" };
  } catch {
    return {
      ecosystem: "node",
      findings: mockNodeFindings(),
      source: "mock",
    };
  }
}

function mockNodeFindings(): DependencyFindingDTO[] {
  return [];
}
