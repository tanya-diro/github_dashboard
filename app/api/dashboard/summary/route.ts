import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getDashboardPageData } from "@/lib/data/dashboard";
import { getDefaultOrganizationId } from "@/lib/org";

export async function GET() {
  const unauthorized = await requireApiAuth();
  if (unauthorized) return unauthorized;

  const orgId = await getDefaultOrganizationId();
  const data = await getDashboardPageData(orgId);

  return NextResponse.json({
    aggregates: data.aggregates,
    trend: data.trend,
    technologies: data.technologies,
    staleHighlight: data.staleHighlight,
    lastScanAt: data.lastScanAt?.toISOString() ?? null,
  });
}
