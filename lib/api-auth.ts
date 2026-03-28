import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { verifySessionValue } from "@/lib/auth/session";

export async function requireApiAuth(): Promise<NextResponse | null> {
  const jar = await cookies();
  const v = jar.get(SESSION_COOKIE)?.value;
  if (!v || !verifySessionValue(v)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
