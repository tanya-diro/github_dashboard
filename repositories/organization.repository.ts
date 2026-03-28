import { prisma } from "@/lib/prisma";

export async function getOrCreateOrganization(githubLogin: string, name: string) {
  return prisma.organization.upsert({
    where: { githubLogin },
    create: { githubLogin, name },
    update: { name },
  });
}

export async function getOrganizationByLogin(githubLogin: string) {
  return prisma.organization.findUnique({ where: { githubLogin } });
}
