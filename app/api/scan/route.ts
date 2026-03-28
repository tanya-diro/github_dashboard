import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { runOrganizationScan } from "@/jobs/scan-orchestrator";
import { getGithubOrg } from "@/lib/config";

export async function POST() {
  const unauthorized = await requireApiAuth();
  if (unauthorized) return unauthorized;

  try {
    const { scanRunId, summary } = await runOrganizationScan(getGithubOrg());
    return NextResponse.json({ scanRunId, summary });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Scan failed" },
      { status: 500 },
    );
  }
}
