import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { getDefaultOrganizationId } from "@/lib/org";

export async function GET() {
  const unauthorized = await requireApiAuth();
  if (unauthorized) return unauthorized;

  const orgId = await getDefaultOrganizationId();
  if (!orgId) return NextResponse.json({ items: [] });

  const items = await prisma.scanRun.findMany({
    where: { organizationId: orgId },
    orderBy: { startedAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ items });
}
