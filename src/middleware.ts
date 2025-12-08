// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Rules:
 *  - Always redirect "/" -> "/dashboard" (so nobody can access "/")
 *  - Protect "/dashboard" (redirect unauthenticated users to sign-in)
 *  - Keep mustChangePassword flow (but allow visiting /change-password anytime if authenticated)
 */

const SIGNIN_ROUTE = "/api/auth/signin";
const DASHBOARD_ROUTE = "/dashboard";
const CHANGE_PW_ROUTE = "/change-password";

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1) Always redirect root to /dashboard (so "/" cannot be accessed)
  if (pathname === "/") {
    return NextResponse.redirect(new URL(DASHBOARD_ROUTE, req.url));
  }

  // 2) Read NextAuth token server-side
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  // 2.a) If request is for the change-password page:
  //      - allow authenticated users to access it any number of times
  //      - redirect unauthenticated users to sign-in
  if (pathname.startsWith(CHANGE_PW_ROUTE)) {
    if (!token) {
      return NextResponse.redirect(new URL(SIGNIN_ROUTE, req.url));
    }
    return NextResponse.next();
  }

  // 3) If user must change password, force them to the change page
  if (
    token?.mustChangePassword &&
    !pathname.startsWith(CHANGE_PW_ROUTE) &&
    !pathname.startsWith("/api/auth")
  ) {
    return NextResponse.redirect(new URL(CHANGE_PW_ROUTE, req.url));
  }

  // 4) Protect /dashboard — redirect unauthenticated users to sign-in
  if (pathname.startsWith(DASHBOARD_ROUTE) && !token) {
    return NextResponse.redirect(new URL(SIGNIN_ROUTE, req.url));
  }

  // allow everything else
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",                 // ensure root is matched so it redirects
    "/dashboard/:path*", // protect dashboard
    "/booking/:path*",
    "/preview/:path*",
    "/admin/:path*",
    "/change-password",
  ],
};
