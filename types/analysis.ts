export interface LocResult {
  totalLines: number;
  byLanguage: Record<string, number>;
  source: "cloc" | "mock" | "unavailable";
}

export interface DependencyFindingDTO {
  name: string;
  version?: string;
  scope?: string;
  ecosystem: string;
  status: string;
  isUnused: boolean;
  detail?: Record<string, unknown>;
}

export interface DependencyAnalysisResult {
  ecosystem: string;
  findings: DependencyFindingDTO[];
  raw?: Record<string, unknown>;
  source: "depcheck" | "knip" | "mvn" | "gradle" | "python" | "mock" | "none";
}

export interface TechnologyProfileDTO {
  primaryLanguage: string | null;
  languages: { name: string; percentage: number; bytes: number }[];
  frameworks: string[];
  packageManagers: string[];
  infra: string[];
}

export interface DockerImageDTO {
  imageName: string;
  tag: string;
  sizeBytes: number | null;
  lastPushedAt: string | null;
  source: "registry" | "mock" | "estimate" | "none" | "github-packages";
}

export interface ActivityEventDTO {
  type: "WORKFLOW_RUN" | "COMMIT" | "PUSH" | "OTHER";
  eventDate: string;
  source: string;
  payload?: Record<string, unknown>;
}
