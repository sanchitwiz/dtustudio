// middleware.ts
import type { NextRequest } from "next/server";

export default function middleware(req: NextRequest) {
  return new Response("MIDDLEWARE RAN", { status: 200 });
}

export const config = { matcher: ['/:path*'] };
