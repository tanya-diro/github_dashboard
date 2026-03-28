import type { GithubLanguageDTO } from "@/types/github";
import type { TechnologyProfileDTO } from "@/types/analysis";

export interface TechnologyDetectionService {
  buildProfile(languages: GithubLanguageDTO[], manifestFiles: string[]): TechnologyProfileDTO;
}

export class DefaultTechnologyDetectionService implements TechnologyDetectionService {
  buildProfile(languages: GithubLanguageDTO[], manifestFiles: string[]): TechnologyProfileDTO {
    const sorted = [...languages].sort((a, b) => b.bytes - a.bytes);
    const primaryLanguage = sorted[0]?.name ?? null;
    const packageManagers: string[] = [];
    const infra: string[] = [];
    const frameworks: string[] = [];

    const has = (f: string) => manifestFiles.some((m) => m === f || m.endsWith(`/${f}`));
    if (has("package.json")) packageManagers.push("npm");
    if (has("pnpm-lock.yaml")) packageManagers.push("pnpm");
    if (has("yarn.lock")) packageManagers.push("yarn");
    if (has("pom.xml")) packageManagers.push("maven");
    if (has("build.gradle") || has("build.gradle.kts")) packageManagers.push("gradle");
    if (has("requirements.txt") || has("pyproject.toml")) packageManagers.push("pip");
    if (has("go.mod")) packageManagers.push("go-modules");
    if (has("Cargo.toml")) packageManagers.push("cargo");
    if (has("Dockerfile")) infra.push("Docker");

    if (primaryLanguage === "TypeScript" || primaryLanguage === "JavaScript") {
      frameworks.push("Node.js ecosystem");
    }
    if (primaryLanguage === "Java") frameworks.push("JVM ecosystem");
    if (primaryLanguage === "Python") frameworks.push("Python ecosystem");
    if (primaryLanguage === "Go") frameworks.push("Go modules");
    if (primaryLanguage === "Rust") frameworks.push("Cargo / async Rust");
    if (primaryLanguage === "Swift" || primaryLanguage === "Kotlin") {
      frameworks.push("Mobile / native tooling");
    }

    return {
      primaryLanguage,
      languages: sorted.map((l) => ({
        name: l.name,
        percentage: l.percentage,
        bytes: l.bytes,
      })),
      frameworks: Array.from(new Set(frameworks)),
      packageManagers: Array.from(new Set(packageManagers)),
      infra: Array.from(new Set(infra)),
    };
  }
}
