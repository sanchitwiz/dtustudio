// middleware.ts
import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // If user must change password and not on change-password page or auth routes
    if (
      token?.mustChangePassword && 
      !pathname.startsWith('/change-password') &&
      !pathname.startsWith('/api/auth')
    ) {
      const url = new URL('/change-password', req.url);
      return NextResponse.redirect(url);
    }

    // Prevent accessing change-password if not needed
    if (
      !token?.mustChangePassword && 
      pathname.startsWith('/change-password')
    ) {
      const url = new URL('/dashboard', req.url);
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/booking/:path*',
    '/preview/:path*',
    '/admin/:path*',
    '/change-password',
  ],
};
