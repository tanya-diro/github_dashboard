import type { DependencyAnalysisResult } from "@/types/analysis";

export async function analyzeGradleDependencies(): Promise<DependencyAnalysisResult> {
  return {
    ecosystem: "gradle",
    findings: [],
    raw: {
      note: "Gradle dependency analysis requires a checked-out repo and ./gradlew dependencyInsight wiring.",
    },
    source: "gradle",
  };
}
