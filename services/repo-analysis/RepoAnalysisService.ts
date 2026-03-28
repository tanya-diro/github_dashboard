import type { LocResult } from "@/types/analysis";
import { isGithubMockMode } from "@/lib/config";
import { MOCK_REPO_TEMPLATES } from "@/lib/mock-repo-templates";
import type { ClocService } from "@/services/loc/ClocService";
import type { DefaultDependencyAnalysisService } from "@/services/dependencies/DependencyAnalysisService";
import type { DefaultTechnologyDetectionService } from "@/services/technology/TechnologyDetectionService";
import type { DockerService } from "@/services/docker/DockerService";
import type { GithubRepositoryDTO, GithubLanguageDTO } from "@/types/github";
import { createClocService } from "@/services/loc/ClocService";

export interface RepoAnalysisInput {
  fullName: string;
  owner: string;
  repo: string;
  githubRepo: GithubRepositoryDTO;
  languages: GithubLanguageDTO[];
  manifests: string[];
  localRepoPath?: string;
}

export interface RepoAnalysisSnapshot {
  loc: LocResult;
  unusedDependencyCount: number;
  primaryTechnology: string | null;
  dockerImageSizeMb: number | null;
  hasDockerfile: boolean;
}

/**
 * Aggregates analyzer outputs for persistence — keeps scan orchestration thin.
 */
export class RepoAnalysisService {
  constructor(
    private readonly cloc: ClocService,
    private readonly deps: DefaultDependencyAnalysisService,
    private readonly tech: DefaultTechnologyDetectionService,
    private readonly docker: DockerService,
  ) {}

  async buildSnapshot(input: RepoAnalysisInput): Promise<RepoAnalysisSnapshot> {
    const tmpl = MOCK_REPO_TEMPLATES.find((t) => t.repo.fullName === input.fullName);
    let loc: LocResult;

    if (isGithubMockMode() && tmpl) {
      loc = { ...tmpl.loc };
    } else if (input.localRepoPath) {
      loc = await this.cloc.countLines(input.localRepoPath);
    } else if (tmpl) {
      loc = { ...tmpl.loc };
    } else {
      loc = await this.cloc.countLines();
      const totalFromLang = input.languages.reduce((s, l) => s + l.bytes, 0);
      if (loc.totalLines === 0 && totalFromLang > 0) {
        loc = {
          totalLines: Math.round(totalFromLang / 40),
          byLanguage: Object.fromEntries(input.languages.map((l) => [l.name, Math.round(l.bytes / 40)])),
          source: "unavailable",
        };
      }
    }

    const depResult = await this.deps.analyze(input.fullName, input.manifests, input.localRepoPath);
    const profile = this.tech.buildProfile(input.languages, input.manifests);
    const hasDockerfile = input.manifests.some((m) => m === "Dockerfile" || m.endsWith("Dockerfile"));

    let dockerImageSizeMb: number | null = null;
    if (isGithubMockMode() && tmpl?.docker?.sizeBytes != null) {
      dockerImageSizeMb = Math.round((tmpl.docker.sizeBytes / (1024 * 1024)) * 100) / 100;
    } else {
      const img = await this.docker.inspectRepositoryImage(input.owner, input.repo, input.githubRepo, hasDockerfile);
      dockerImageSizeMb =
        img?.sizeBytes != null ? Math.round((img.sizeBytes / (1024 * 1024)) * 100) / 100 : null;
    }

    return {
      loc,
      unusedDependencyCount: depResult.findings.filter((f) => f.isUnused).length,
      primaryTechnology: profile.primaryLanguage,
      dockerImageSizeMb,
      hasDockerfile,
    };
  }
}

export function createRepoAnalysisService(
  deps: DefaultDependencyAnalysisService,
  tech: DefaultTechnologyDetectionService,
  docker: DockerService,
): RepoAnalysisService {
  return new RepoAnalysisService(createClocService(), deps, tech, docker);
}
