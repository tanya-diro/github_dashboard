import type { DependencyAnalysisResult } from "@/types/analysis";

export async function analyzePythonDependencies(): Promise<DependencyAnalysisResult> {
  return {
    ecosystem: "python",
    findings: [],
    raw: {
      note: "Python unused dependency detection can integrate pip-check / deptry when a workspace is available.",
    },
    source: "python",
  };
}
