import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSessionSecret } from "@/lib/config";
import { SESSION_COOKIE } from "./constants";

export { SESSION_COOKIE };

function signPayload(payload: string): string {
  const h = createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
  return `${payload}.${h}`;
}

export function createSessionValue(): string {
  const nonce = randomBytes(16).toString("hex");
  const payload = `${Date.now()}:${nonce}`;
  return Buffer.from(signPayload(payload), "utf8").toString("base64url");
}

export function verifySessionValue(token: string): boolean {
  try {
    const raw = Buffer.from(token, "base64url").toString("utf8");
    const lastDot = raw.lastIndexOf(".");
    if (lastDot <= 0) return false;
    const payload = raw.slice(0, lastDot);
    const sig = raw.slice(lastDot + 1);
    const expected = createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function setSessionCookie() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, createSessionValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}

export async function isAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const v = jar.get(SESSION_COOKIE)?.value;
  if (!v) return false;
  return verifySessionValue(v);
}
