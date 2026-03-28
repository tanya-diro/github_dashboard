import type {
  ActivityEventDTO,
  DependencyFindingDTO,
  DockerImageDTO,
  LocResult,
  TechnologyProfileDTO,
} from "@/types/analysis";
import type { GithubBranchDTO, GithubRepositoryDTO, GithubWorkflowRunDTO } from "@/types/github";

export interface MockRepoTemplate {
  repo: GithubRepositoryDTO;
  branches: GithubBranchDTO[];
  languagesFromApi: Record<string, number>;
  manifests: string[];
  loc: LocResult;
  dependencies: DependencyFindingDTO[];
  docker: DockerImageDTO | null;
  hasDockerfile: boolean;
  workflowRuns: GithubWorkflowRunDTO[];
  activities: ActivityEventDTO[];
}

const now = () => new Date();

function daysAgo(d: number) {
  const x = new Date();
  x.setDate(x.getDate() - d);
  return x.toISOString();
}

export const MOCK_ORG_LOGIN = "demo-org";
export const MOCK_ORG_NAME = "Demo Organization";

export const MOCK_REPO_TEMPLATES: MockRepoTemplate[] = [
  {
    repo: {
      id: 1001,
      nodeId: "R_1001",
      name: "web-console",
      fullName: "demo-org/web-console",
      htmlUrl: "https://github.com/demo-org/web-console",
      defaultBranch: "main",
      archived: false,
      visibility: "private",
      pushedAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    branches: [
      { name: "main", commitSha: "a1b2c3d", commitDate: daysAgo(2) },
      { name: "feature/auth", commitSha: "e4f5g6h", commitDate: daysAgo(5) },
      { name: "release/2.1", commitSha: "i7j8k9l", commitDate: daysAgo(14) },
      { name: "chore/deps", commitSha: "m0n1o2p", commitDate: daysAgo(40) },
    ],
    languagesFromApi: { TypeScript: 62, CSS: 18, JavaScript: 12, Shell: 8 },
    manifests: ["package.json", "Dockerfile"],
    loc: {
      totalLines: 42800,
      byLanguage: { TypeScript: 26000, CSS: 9000, JavaScript: 6200, Shell: 1600 },
      source: "mock",
    },
    dependencies: [
      {
        name: "lodash",
        version: "^4.17.21",
        scope: "dependencies",
        ecosystem: "node",
        status: "unused",
        isUnused: true,
        detail: { file: "package.json" },
      },
      {
        name: "moment",
        version: "^2.29.4",
        scope: "dependencies",
        ecosystem: "node",
        status: "unused",
        isUnused: true,
        detail: { file: "package.json" },
      },
    ],
    docker: {
      imageName: "ghcr.io/demo-org/web-console",
      tag: "latest",
      sizeBytes: 312 * 1024 * 1024,
      lastPushedAt: daysAgo(3),
      source: "mock",
    },
    hasDockerfile: true,
    workflowRuns: [
      {
        id: 501,
        name: "CI",
        status: "completed",
        conclusion: "success",
        runStartedAt: daysAgo(2),
        updatedAt: daysAgo(2),
        htmlUrl: "https://github.com/demo-org/web-console/actions/runs/501",
      },
    ],
    activities: [
      {
        type: "WORKFLOW_RUN",
        eventDate: daysAgo(2),
        source: "github-actions",
        payload: { runId: 501 },
      },
      { type: "PUSH", eventDate: daysAgo(2), source: "git" },
    ],
  },
  {
    repo: {
      id: 1002,
      nodeId: "R_1002",
      name: "billing-api",
      fullName: "demo-org/billing-api",
      htmlUrl: "https://github.com/demo-org/billing-api",
      defaultBranch: "main",
      archived: false,
      visibility: "private",
      pushedAt: daysAgo(45),
      updatedAt: daysAgo(45),
    },
    branches: [
      { name: "main", commitSha: "q1r2s3t", commitDate: daysAgo(45) },
      { name: "hotfix/vat", commitSha: "u4v5w6x", commitDate: daysAgo(50) },
    ],
    languagesFromApi: { Java: 88, Kotlin: 12 },
    manifests: ["pom.xml"],
    loc: {
      totalLines: 78200,
      byLanguage: { Java: 68000, Kotlin: 10200 },
      source: "mock",
    },
    dependencies: [
      {
        name: "commons-logging:commons-logging",
        version: "1.2",
        scope: "compile",
        ecosystem: "maven",
        status: "unused",
        isUnused: true,
      },
    ],
    docker: null,
    hasDockerfile: false,
    workflowRuns: [],
    activities: [{ type: "COMMIT", eventDate: daysAgo(45), source: "git" }],
  },
  {
    repo: {
      id: 1003,
      nodeId: "R_1003",
      name: "data-pipeline",
      fullName: "demo-org/data-pipeline",
      htmlUrl: "https://github.com/demo-org/data-pipeline",
      defaultBranch: "main",
      archived: false,
      visibility: "internal",
      pushedAt: daysAgo(10),
      updatedAt: daysAgo(10),
    },
    branches: [
      { name: "main", commitSha: "y7z8a9b", commitDate: daysAgo(10) },
      { name: "experiment/spark3", commitSha: "c0d1e2f", commitDate: daysAgo(12) },
      { name: "staging", commitSha: "g3h4i5j", commitDate: daysAgo(20) },
    ],
    languagesFromApi: { Python: 74, Dockerfile: 8, Shell: 18 },
    manifests: ["requirements.txt", "pyproject.toml", "Dockerfile"],
    loc: {
      totalLines: 22400,
      byLanguage: { Python: 19800, Shell: 2000, Dockerfile: 600 },
      source: "mock",
    },
    dependencies: [],
    docker: {
      imageName: "demo-org/data-pipeline",
      tag: "v1.4.2",
      sizeBytes: 890 * 1024 * 1024,
      lastPushedAt: daysAgo(11),
      source: "mock",
    },
    hasDockerfile: true,
    workflowRuns: [
      {
        id: 601,
        name: "Nightly",
        status: "completed",
        conclusion: "success",
        runStartedAt: daysAgo(10),
        updatedAt: daysAgo(10),
        htmlUrl: "https://github.com/demo-org/data-pipeline/actions/runs/601",
      },
    ],
    activities: [
      { type: "WORKFLOW_RUN", eventDate: daysAgo(10), source: "github-actions" },
      { type: "PUSH", eventDate: daysAgo(10), source: "git" },
    ],
  },
  {
    repo: {
      id: 1004,
      nodeId: "R_1004",
      name: "mobile-shell",
      fullName: "demo-org/mobile-shell",
      htmlUrl: "https://github.com/demo-org/mobile-shell",
      defaultBranch: "develop",
      archived: false,
      visibility: "private",
      pushedAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    branches: [
      { name: "develop", commitSha: "k6l7m8n", commitDate: daysAgo(5) },
      { name: "main", commitSha: "o9p0q1r", commitDate: daysAgo(30) },
    ],
    languagesFromApi: { Swift: 55, Kotlin: 45 },
    manifests: ["Package.swift", "build.gradle"],
    loc: {
      totalLines: 35600,
      byLanguage: { Swift: 19600, Kotlin: 16000 },
      source: "mock",
    },
    dependencies: [
      {
        name: "com.example:legacy-sdk",
        version: "0.9.0",
        scope: "implementation",
        ecosystem: "gradle",
        status: "unused",
        isUnused: true,
      },
    ],
    docker: {
      imageName: "demo-org/mobile-shell",
      tag: "builder",
      sizeBytes: 120 * 1024 * 1024,
      lastPushedAt: daysAgo(60),
      source: "mock",
    },
    hasDockerfile: true,
    workflowRuns: [],
    activities: [{ type: "COMMIT", eventDate: daysAgo(5), source: "git" }],
  },
  {
    repo: {
      id: 1005,
      nodeId: "R_1005",
      name: "rust-workers",
      fullName: "demo-org/rust-workers",
      htmlUrl: "https://github.com/demo-org/rust-workers",
      defaultBranch: "main",
      archived: true,
      visibility: "public",
      pushedAt: daysAgo(400),
      updatedAt: daysAgo(400),
    },
    branches: [{ name: "main", commitSha: "s2t3u4v", commitDate: daysAgo(400) }],
    languagesFromApi: { Rust: 100 },
    manifests: ["Cargo.toml"],
    loc: {
      totalLines: 12100,
      byLanguage: { Rust: 12100 },
      source: "mock",
    },
    dependencies: [],
    docker: null,
    hasDockerfile: false,
    workflowRuns: [],
    activities: [{ type: "COMMIT", eventDate: daysAgo(400), source: "git" }],
  },
];

export function technologyFromTemplate(t: MockRepoTemplate): TechnologyProfileDTO {
  const entries = Object.entries(t.languagesFromApi).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
  const languages = entries.map(([name, bytes]) => ({
    name,
    percentage: Math.round((bytes / total) * 1000) / 10,
    bytes,
  }));
  const frameworks: string[] = [];
  const packageManagers: string[] = [];
  const infra: string[] = [];
  if (t.manifests.includes("package.json")) packageManagers.push("npm");
  if (t.manifests.includes("pom.xml")) packageManagers.push("maven");
  if (t.manifests.includes("build.gradle")) packageManagers.push("gradle");
  if (t.manifests.includes("requirements.txt") || t.manifests.includes("pyproject.toml")) {
    packageManagers.push("pip");
  }
  if (t.manifests.includes("Cargo.toml")) packageManagers.push("cargo");
  if (t.manifests.includes("Package.swift")) packageManagers.push("swift-pm");
  if (t.manifests.some((m) => m === "Dockerfile" || m.endsWith("Dockerfile"))) {
    infra.push("Docker");
  }
  if (languages[0]?.name === "TypeScript") frameworks.push("Next.js", "React");
  if (languages[0]?.name === "Java") frameworks.push("Spring Boot");
  if (languages[0]?.name === "Python") frameworks.push("Apache Spark", "Pandas");
  if (languages[0]?.name === "Rust") frameworks.push("Tokio");
  return {
    primaryLanguage: languages[0]?.name ?? null,
    languages,
    frameworks,
    packageManagers,
    infra,
  };
}

export function lastUsedDateForTemplate(t: MockRepoTemplate): Date {
  const wf = t.workflowRuns
    .filter((r) => r.updatedAt)
    .map((r) => new Date(r.updatedAt!).getTime());
  const branchDates = t.branches.map((b) => new Date(b.commitDate).getTime());
  const activityDates = t.activities.map((a) => new Date(a.eventDate).getTime());
  const maxTs = Math.max(0, ...wf, ...branchDates, ...activityDates);
  return new Date(maxTs || now().getTime());
}

export function topBranches(t: MockRepoTemplate, n: number): GithubBranchDTO[] {
  return [...t.branches]
    .sort((a, b) => new Date(b.commitDate).getTime() - new Date(a.commitDate).getTime())
    .slice(0, n);
}
