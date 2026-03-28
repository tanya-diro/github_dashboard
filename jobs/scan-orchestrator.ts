import { ActivityType, RepoVisibility, ScanStatus } from "@prisma/client";
import type { GithubLanguageDTO } from "@/types/github";
import { prisma } from "@/lib/prisma";
import { getGithubOrg, getScanRepoDelayMs, isGithubMockMode } from "@/lib/config";
import { lastUsedDateFromRepoList, parseOwnerRepo } from "@/lib/github-repo-list";
import { DefaultTechnologyDetectionService } from "@/services/technology/TechnologyDetectionService";
import {
  lastUsedDateForTemplate,
  MOCK_ORG_NAME,
  MOCK_REPO_TEMPLATES,
  technologyFromTemplate,
  topBranches,
} from "@/lib/mock-repo-templates";
import { getOrCreateOrganization } from "@/repositories/organization.repository";
import { mapGithubVisibility } from "@/repositories/repository.repository";
import { createGithubService } from "@/services/github";

export interface ScanSummary {
  organization: string;
  /** Repos returned by GitHub list (after pagination). */
  repositoriesDiscovered: number;
  repositoriesProcessed: number;
  errors: string[];
}

export async function runOrganizationScan(orgLogin?: string): Promise<{ scanRunId: string; summary: ScanSummary }> {
  const org = orgLogin ?? getGithubOrg();
  const github = createGithubService();
  const liveMinimal = !isGithubMockMode();

  const organization = await getOrCreateOrganization(org, isGithubMockMode() ? MOCK_ORG_NAME : org);

  const scanRun = await prisma.scanRun.create({
    data: { organizationId: organization.id, status: ScanStatus.RUNNING },
  });

  const errors: string[] = [];
  let repositoriesProcessed = 0;
  const techDetector = new DefaultTechnologyDetectionService();

  try {
    const remoteRepos = await github.listOrganizationRepositories(org);

    for (const gr of remoteRepos) {
      try {
        const visibility = mapGithubVisibility(gr.visibility);
        const tmpl = MOCK_REPO_TEMPLATES.find((t) => t.repo.fullName === gr.fullName);

        let resolvedLastUsed: Date;
        let linesOfCode: number;
        let primaryTechnology: string | null;
        let dockerImageSizeMb: number | null;
        let unusedDependencyCount: number;
        let hasDockerfile: boolean;
        let branchesForDb: Array<{ name: string; lastCommitSha: string | null; lastCommitDate: Date | null }>;
        let dockerRows: Array<{
          imageName: string;
          tag: string;
          sizeBytes: bigint | null;
          lastPushedAt: Date | null;
        }>;
        let activityRows: Array<{
          type: ActivityType;
          eventDate: Date;
          source: string;
          payloadJson?: object;
        }>;
        let depFindings: Array<{
          name: string;
          version: string | null;
          scope: string | null;
          ecosystem: string;
          status: string;
          isUnused: boolean;
          detail?: object;
        }>;
        let profileDto: {
          primaryLanguage: string | null;
          languages: { name: string; percentage: number; bytes: number }[];
          frameworks: string[];
          packageManagers: string[];
          infra: string[];
        };

        if (liveMinimal) {
          resolvedLastUsed = lastUsedDateFromRepoList(gr);
          unusedDependencyCount = 0;
          branchesForDb = [];
          activityRows = [];
          depFindings = [];
          dockerImageSizeMb = null;
          hasDockerfile = false;
          dockerRows = [];
          const parsed = parseOwnerRepo(gr.fullName);
          let languagesForProfile: GithubLanguageDTO[] = [];
          if (parsed) {
            try {
              languagesForProfile = await github.listLanguages(parsed.owner, parsed.repo);
            } catch (e) {
              errors.push(
                `${gr.fullName} (languages): ${e instanceof Error ? e.message : String(e)}`,
              );
            }
          }
          if (parsed) {
            try {
              const dockerSig = await github.getDockerRepositorySignals(
                parsed.owner,
                parsed.repo,
                gr.defaultBranch,
              );
              hasDockerfile = dockerSig.hasDockerfile;
              const img = dockerSig.image;
              if (img?.sizeBytes != null && img.sizeBytes > 0) {
                dockerImageSizeMb = Math.round((img.sizeBytes / (1024 * 1024)) * 100) / 100;
                dockerRows = [
                  {
                    imageName: img.imageName,
                    tag: img.tag,
                    sizeBytes: BigInt(img.sizeBytes),
                    lastPushedAt: img.lastPushedAt ? new Date(img.lastPushedAt) : null,
                  },
                ];
              }
            } catch (e) {
              errors.push(
                `${gr.fullName} (docker): ${e instanceof Error ? e.message : String(e)}`,
              );
            }
          }
          profileDto = techDetector.buildProfile(
            languagesForProfile,
            hasDockerfile ? ["Dockerfile"] : [],
          );
          primaryTechnology = profileDto.primaryLanguage;
          linesOfCode = languagesForProfile.length
            ? languagesForProfile.reduce((s, l) => s + Math.round(l.bytes / 40), 0)
            : 0;
        } else if (tmpl) {
          resolvedLastUsed = lastUsedDateForTemplate(tmpl);
          profileDto = technologyFromTemplate(tmpl);
          depFindings = tmpl.dependencies.map((d) => ({
            name: d.name,
            version: d.version ?? null,
            scope: d.scope ?? null,
            ecosystem: d.ecosystem,
            status: d.status,
            isUnused: d.isUnused,
            detail: d.detail as object | undefined,
          }));
          linesOfCode = tmpl.loc.totalLines;
          primaryTechnology = profileDto.primaryLanguage;
          dockerImageSizeMb =
            tmpl.docker?.sizeBytes != null
              ? Math.round((tmpl.docker.sizeBytes / (1024 * 1024)) * 100) / 100
              : null;
          unusedDependencyCount = depFindings.filter((f) => f.isUnused).length;
          hasDockerfile = tmpl.hasDockerfile;
          branchesForDb = topBranches(tmpl, 3).map((b) => ({
            name: b.name,
            lastCommitSha: b.commitSha,
            lastCommitDate: new Date(b.commitDate),
          }));
          dockerRows = tmpl.docker
            ? [
                {
                  imageName: tmpl.docker.imageName,
                  tag: tmpl.docker.tag,
                  sizeBytes: BigInt(tmpl.docker.sizeBytes ?? 0),
                  lastPushedAt: tmpl.docker.lastPushedAt ? new Date(tmpl.docker.lastPushedAt) : null,
                },
              ]
            : [];
          activityRows = tmpl.activities.map((a) => ({
            type: mapActivity(a.type),
            eventDate: new Date(a.eventDate),
            source: a.source,
            payloadJson: a.payload as object | undefined,
          }));
        } else {
          resolvedLastUsed = lastUsedDateFromRepoList(gr);
          linesOfCode = 0;
          primaryTechnology = null;
          dockerImageSizeMb = null;
          unusedDependencyCount = 0;
          hasDockerfile = false;
          branchesForDb = [];
          dockerRows = [];
          activityRows = [];
          depFindings = [];
          profileDto = {
            primaryLanguage: null,
            languages: [],
            frameworks: [],
            packageManagers: [],
            infra: [],
          };
        }

        await prisma.$transaction(async (tx) => {
          const repoRow = await tx.repository.upsert({
            where: { githubId: String(gr.id) },
            create: {
              organizationId: organization.id,
              githubId: String(gr.id),
              name: gr.name,
              fullName: gr.fullName,
              url: gr.htmlUrl,
              defaultBranch: gr.defaultBranch,
              isArchived: gr.archived,
              visibility: visibility as RepoVisibility,
              lastUsedDate: resolvedLastUsed,
              linesOfCode,
              primaryTechnology,
              dockerImageSizeMb,
              unusedDependencyCount,
              hasDockerfile,
              lastScanAt: new Date(),
            },
            update: {
              name: gr.name,
              fullName: gr.fullName,
              url: gr.htmlUrl,
              defaultBranch: gr.defaultBranch,
              isArchived: gr.archived,
              visibility: visibility as RepoVisibility,
              lastUsedDate: resolvedLastUsed,
              linesOfCode,
              primaryTechnology,
              dockerImageSizeMb,
              unusedDependencyCount,
              hasDockerfile,
              lastScanAt: new Date(),
            },
          });

          await tx.branch.deleteMany({ where: { repositoryId: repoRow.id } });
          if (branchesForDb.length) {
            await tx.branch.createMany({
              data: branchesForDb.map((b) => ({ ...b, repositoryId: repoRow.id })),
            });
          }

          await tx.technologyProfile.upsert({
            where: { repositoryId: repoRow.id },
            create: {
              repositoryId: repoRow.id,
              primaryLanguage: profileDto.primaryLanguage,
              languagesJson: profileDto.languages as object[],
              frameworksJson: profileDto.frameworks,
              packageManagersJson: profileDto.packageManagers,
              infraJson: profileDto.infra,
            },
            update: {
              primaryLanguage: profileDto.primaryLanguage,
              languagesJson: profileDto.languages as object[],
              frameworksJson: profileDto.frameworks,
              packageManagersJson: profileDto.packageManagers,
              infraJson: profileDto.infra,
            },
          });

          await tx.dependencyFinding.deleteMany({ where: { repositoryId: repoRow.id } });
          if (depFindings.length) {
            await tx.dependencyFinding.createMany({
              data: depFindings.map((f) => ({
                repositoryId: repoRow.id,
                name: f.name,
                version: f.version,
                scope: f.scope,
                ecosystem: f.ecosystem,
                status: f.status,
                isUnused: f.isUnused,
                detailJson: f.detail,
              })),
            });
          }

          await tx.dockerImageInfo.deleteMany({ where: { repositoryId: repoRow.id } });
          if (dockerRows.length) {
            await tx.dockerImageInfo.createMany({
              data: dockerRows.map((d) => ({ ...d, repositoryId: repoRow.id })),
            });
          }

          await tx.activityRecord.deleteMany({ where: { repositoryId: repoRow.id } });
          if (activityRows.length) {
            await tx.activityRecord.createMany({
              data: activityRows.map((a) => ({ ...a, repositoryId: repoRow.id })),
            });
          }
        });

        repositoriesProcessed++;
        if (liveMinimal) {
          const delayMs = getScanRepoDelayMs();
          if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
        }
      } catch (e) {
        errors.push(`${gr.fullName}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    const summary: ScanSummary = {
      organization: org,
      repositoriesDiscovered: remoteRepos.length,
      repositoriesProcessed,
      errors,
    };
    await prisma.scanRun.update({
      where: { id: scanRun.id },
      data: {
        status: ScanStatus.COMPLETED,
        completedAt: new Date(),
        summaryJson: summary as object,
      },
    });

    return { scanRunId: scanRun.id, summary };
  } catch (e) {
    await prisma.scanRun.update({
      where: { id: scanRun.id },
      data: {
        status: ScanStatus.FAILED,
        completedAt: new Date(),
        summaryJson: { error: e instanceof Error ? e.message : String(e) } as object,
      },
    });
    throw e;
  }
}

function mapActivity(
  t: "WORKFLOW_RUN" | "COMMIT" | "PUSH" | "OTHER",
): ActivityType {
  if (t === "WORKFLOW_RUN") return ActivityType.WORKFLOW_RUN;
  if (t === "COMMIT") return ActivityType.COMMIT;
  if (t === "PUSH") return ActivityType.PUSH;
  return ActivityType.OTHER;
}
