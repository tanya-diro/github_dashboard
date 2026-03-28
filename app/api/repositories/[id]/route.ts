import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getRepositoryDetail } from "@/repositories/repository.repository";

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const unauthorized = await requireApiAuth();
  if (unauthorized) return unauthorized;

  const { id } = ctx.params;
  const repo = await getRepositoryDetail(id);
  if (!repo) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    ...repo,
    dockerImages: repo.dockerImages.map((d) => ({
      ...d,
      sizeBytes: d.sizeBytes?.toString() ?? null,
    })),
  });
}
