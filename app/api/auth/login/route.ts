import { NextResponse } from "next/server";
import { getInternalPassword } from "@/lib/config";
import { setSessionCookie } from "@/lib/auth/session";

export async function POST(req: Request) {
  let body: { password?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.password || body.password !== getInternalPassword()) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  await setSessionCookie();
  return NextResponse.json({ ok: true });
}
