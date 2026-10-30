import { NextResponse } from "next/server";
import { auth } from "./auth";

/*
 * =========================================================
 * PROTECTED ROUTES
 * =========================================================
 */

const protectedRoutes = [
  "/dashboard",
  "/projects",
  "/findings",
  "/analysis",
  "/reports",
  "/ask",
  "/settings",
];

/*
 * =========================================================
 * AUTH-ONLY ROUTES
 * =========================================================
 */

const authOnlyRoutes = ["/login", "/register"];

function matches(pathname, routes) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export default auth((request) => {
  const { pathname } = request.nextUrl;

  const isProtected = matches(pathname, protectedRoutes);

  const isAuthOnly = matches(pathname, authOnlyRoutes);

  if (!isProtected && !isAuthOnly) {
    return NextResponse.next();
  }

  /*
   * -------------------------------------------------------
   * Auth.js session
   * -------------------------------------------------------
   *
   * Auth.js attaches the authenticated session to:
   *
   * request.auth
   */

  const isAuthenticated = Boolean(request.auth?.user);

  /*
   * -------------------------------------------------------
   * Protected route + no session
   * -------------------------------------------------------
   */

  if (isProtected && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);

    loginUrl.searchParams.set("callbackUrl", request.nextUrl.href);

    return NextResponse.redirect(loginUrl);
  }

  /*
   * -------------------------------------------------------
   * Auth-only route + active session
   * -------------------------------------------------------
   */

  if (isAuthOnly && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*$).*)"],
};
