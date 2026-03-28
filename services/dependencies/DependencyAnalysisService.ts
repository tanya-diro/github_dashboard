import type { DependencyAnalysisResult, DependencyFindingDTO } from "@/types/analysis";
import { MOCK_REPO_TEMPLATES } from "@/lib/mock-repo-templates";
import { isGithubMockMode } from "@/lib/config";
import { detectEcosystem } from "./ecosystem";
import { analyzeGradleDependencies } from "./adapters/gradle-adapter";
import { analyzeMavenDependencies } from "./adapters/maven-adapter";
import { analyzeNodeDependencies } from "./adapters/node-adapter";
import { analyzePythonDependencies } from "./adapters/python-adapter";

export interface DependencyAnalysisService {
  analyze(fullName: string, manifestFiles: string[], localRepoPath?: string): Promise<DependencyAnalysisResult>;
}

export class DefaultDependencyAnalysisService implements DependencyAnalysisService {
  async analyze(fullName: string, manifestFiles: string[], localRepoPath?: string): Promise<DependencyAnalysisResult> {
    if (isGithubMockMode()) {
      const t = MOCK_REPO_TEMPLATES.find((x) => x.repo.fullName === fullName);
      if (t) {
        return {
          ecosystem: detectEcosystem(t.manifests),
          findings: t.dependencies.map((d) => ({ ...d })),
          source: "mock",
        };
      }
    }

    const eco = detectEcosystem(manifestFiles);
    switch (eco) {
      case "node":
        return analyzeNodeDependencies(localRepoPath);
      case "maven":
        return analyzeMavenDependencies(localRepoPath);
      case "gradle":
        return analyzeGradleDependencies();
      case "python":
        return analyzePythonDependencies();
      default:
        return {
          ecosystem: eco,
          findings: [] as DependencyFindingDTO[],
          source: "none",
        };
    }
  }
}
