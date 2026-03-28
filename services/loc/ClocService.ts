import type { LocResult } from "@/types/analysis";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface ClocService {
  countLines(repoPath?: string): Promise<LocResult>;
}

export class MockClocService implements ClocService {
  async countLines(): Promise<LocResult> {
    return {
      totalLines: 0,
      byLanguage: {},
      source: "mock",
    };
  }
}

export class ShellClocService implements ClocService {
  constructor(private readonly fallback: ClocService = new MockClocService()) {}

  async countLines(repoPath?: string): Promise<LocResult> {
    if (!repoPath) return this.fallback.countLines();
    try {
      const { stdout } = await execFileAsync("cloc", [repoPath, "--json", "--quiet"], {
        timeout: 600_000,
        maxBuffer: 50 * 1024 * 1024,
      });
      const data = JSON.parse(stdout) as {
        SUM?: { code?: number };
        [lang: string]: { code?: number } | undefined;
      };
      const byLanguage: Record<string, number> = {};
      let total = 0;
      for (const [key, val] of Object.entries(data)) {
        if (key === "SUM" || key === "header") continue;
        const code = (val as { code?: number })?.code;
        if (typeof code === "number") {
          byLanguage[key] = code;
          total += code;
        }
      }
      if (data.SUM?.code && total === 0) total = data.SUM.code;
      return { totalLines: total || data.SUM?.code || 0, byLanguage, source: "cloc" };
    } catch {
      return this.fallback.countLines();
    }
  }
}

export function createClocService(): ClocService {
  return new ShellClocService(new MockClocService());
}
