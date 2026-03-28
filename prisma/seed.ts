import {
  ActivityType,
  PrismaClient,
  RepoVisibility,
  ScanStatus,
} from "@prisma/client";
import {
  lastUsedDateForTemplate,
  MOCK_ORG_LOGIN,
  MOCK_ORG_NAME,
  MOCK_REPO_TEMPLATES,
  technologyFromTemplate,
  topBranches,
} from "../lib/mock-repo-templates";

const prisma = new PrismaClient();

async function main() {
  await prisma.scanRun.deleteMany();
  await prisma.activityRecord.deleteMany();
  await prisma.dockerImageInfo.deleteMany();
  await prisma.dependencyFinding.deleteMany();
  await prisma.technologyProfile.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.repository.deleteMany();
  await prisma.organization.deleteMany();

  const org = await prisma.organization.create({
    data: { githubLogin: MOCK_ORG_LOGIN, name: MOCK_ORG_NAME },
  });

  for (const tmpl of MOCK_REPO_TEMPLATES) {
    const gr = tmpl.repo;
    const visibility =
      gr.visibility === "public"
        ? RepoVisibility.PUBLIC
        : gr.visibility === "internal"
          ? RepoVisibility.INTERNAL
          : RepoVisibility.PRIVATE;

    const profile = technologyFromTemplate(tmpl);
    const lastUsed = lastUsedDateForTemplate(tmpl);
    const unused = tmpl.dependencies.filter((d) => d.isUnused).length;
    const dockerMb =
      tmpl.docker?.sizeBytes != null
        ? Math.round((tmpl.docker.sizeBytes / (1024 * 1024)) * 100) / 100
        : null;

    const repo = await prisma.repository.create({
      data: {
        organizationId: org.id,
        githubId: String(gr.id),
        name: gr.name,
        fullName: gr.fullName,
        url: gr.htmlUrl,
        defaultBranch: gr.defaultBranch,
        isArchived: gr.archived,
        visibility,
        lastUsedDate: lastUsed,
        linesOfCode: tmpl.loc.totalLines,
        primaryTechnology: profile.primaryLanguage,
        dockerImageSizeMb: dockerMb,
        unusedDependencyCount: unused,
        hasDockerfile: tmpl.hasDockerfile,
        lastScanAt: new Date(),
      },
    });

    await prisma.branch.createMany({
      data: topBranches(tmpl, 3).map((b) => ({
        repositoryId: repo.id,
        name: b.name,
        lastCommitSha: b.commitSha,
        lastCommitDate: new Date(b.commitDate),
      })),
    });

    await prisma.technologyProfile.create({
      data: {
        repositoryId: repo.id,
        primaryLanguage: profile.primaryLanguage,
        languagesJson: profile.languages as unknown as object[],
        frameworksJson: profile.frameworks,
        packageManagersJson: profile.packageManagers,
        infraJson: profile.infra,
      },
    });

    if (tmpl.dependencies.length) {
      await prisma.dependencyFinding.createMany({
        data: tmpl.dependencies.map((d) => ({
          repositoryId: repo.id,
          name: d.name,
          version: d.version,
          scope: d.scope,
          ecosystem: d.ecosystem,
          status: d.status,
          isUnused: d.isUnused,
          detailJson: d.detail as object | undefined,
        })),
      });
    }

    if (tmpl.docker) {
      await prisma.dockerImageInfo.create({
        data: {
          repositoryId: repo.id,
          imageName: tmpl.docker.imageName,
          tag: tmpl.docker.tag,
          sizeBytes: BigInt(tmpl.docker.sizeBytes ?? 0),
          lastPushedAt: tmpl.docker.lastPushedAt ? new Date(tmpl.docker.lastPushedAt) : null,
        },
      });
    }

    for (const a of tmpl.activities) {
      await prisma.activityRecord.create({
        data: {
          repositoryId: repo.id,
          type:
            a.type === "WORKFLOW_RUN"
              ? ActivityType.WORKFLOW_RUN
              : a.type === "COMMIT"
                ? ActivityType.COMMIT
                : a.type === "PUSH"
                  ? ActivityType.PUSH
                  : ActivityType.OTHER,
          eventDate: new Date(a.eventDate),
          source: a.source,
          payloadJson: a.payload as object | undefined,
        },
      });
    }
  }

  await prisma.scanRun.create({
    data: {
      organizationId: org.id,
      status: ScanStatus.COMPLETED,
      completedAt: new Date(),
      summaryJson: { seeded: true, repositories: MOCK_REPO_TEMPLATES.length } as object,
    },
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
