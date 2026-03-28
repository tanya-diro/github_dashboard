import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/system/database-required")) {
    return NextResponse.next();
  }

  const needsDatabase =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/repositories") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/scans");

  if (needsDatabase && !process.env.DATABASE_URL?.trim()) {
    return NextResponse.redirect(new URL("/system/database-required", req.url));
  }

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/repositories",
    "/repositories/:path*",
    "/settings",
    "/settings/:path*",
    "/scans",
    "/scans/:path*",
    "/system/database-required",
  ],
};
