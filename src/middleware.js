import { NextResponse } from 'next/server';

// Routes and the minimum role required to access them
const PROTECTED_ROUTES = [
  { pattern: /^\/profile/, roles: ['customer', 'seller', 'admin'] },
  { pattern: /^\/orders/,  roles: ['customer', 'seller', 'admin'] },
  { pattern: /^\/wishlist/, roles: ['customer', 'seller', 'admin'] },
  { pattern: /^\/seller\//, roles: ['seller', 'admin'] },
  { pattern: /^\/admin\//,  roles: ['admin'] },
];

// Routes only accessible when NOT logged in
const GUEST_ONLY_ROUTES = [/^\/login/, /^\/register/];

const COOKIE_NAME = 'shopzone_token';

function parseJwtPayload(token) {
  try {
    // JWT is base64url: header.payload.signature
    const base64 = token.split('.')[1];
    // atob works in Edge runtime
    const json = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;

  // Decode user from JWT (no signature verification — just for routing decisions)
  // Actual verification happens in every API route
  const user = token ? parseJwtPayload(token) : null;
  const isLoggedIn = !!user && user.exp > Date.now() / 1000;

  // Redirect logged-in users away from login/register
  if (isLoggedIn) {
    for (const pattern of GUEST_ONLY_ROUTES) {
      if (pattern.test(pathname)) {
        const role = user.role;
        const dest = role === 'admin'
          ? '/admin/dashboard'
          : role === 'seller'
          ? '/seller/dashboard'
          : '/';
        return NextResponse.redirect(new URL(dest, request.url));
      }
    }
  }

  // Check protected routes
  for (const route of PROTECTED_ROUTES) {
    if (route.pattern.test(pathname)) {
      if (!isLoggedIn) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
      }
      if (!route.roles.includes(user.role)) {
        // Logged in but wrong role — redirect to home with forbidden notice
        return NextResponse.redirect(new URL('/?forbidden=1', request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  // Run middleware on these paths only (skip API, static, _next)
  matcher: [
    '/profile/:path*',
    '/orders/:path*',
    '/wishlist/:path*',
    '/seller/:path*',
    '/admin/:path*',
    '/login',
    '/register',
  ],
};
