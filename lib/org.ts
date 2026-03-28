import { prisma } from "@/lib/prisma";
import { getGithubOrg } from "@/lib/config";

export async function getDefaultOrganizationId(): Promise<string | null> {
  const login = getGithubOrg();
  const org = await prisma.organization.findFirst({
    where: { githubLogin: login },
  });
  if (org) return org.id;
  const first = await prisma.organization.findFirst({ orderBy: { createdAt: "asc" } });
  return first?.id ?? null;
}
