import { NextRequest, NextResponse } from "next/server";

const protectedPaths = [
  "/profile",
  "/checkout",
  "/orders",
  "/wallet",
  "/seller",
];
const adminPaths = ["/admin"];
const authPaths = ["/auth/login"];

// ✅ FIX: Next.js 16 requires export named "proxy" instead of "middleware"
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("refreshToken")?.value;

  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
  const isAdmin = adminPaths.some((p) => pathname.startsWith(p));
  const isAuth = authPaths.some((p) => pathname.startsWith(p));

  if ((isProtected || isAdmin) && !token) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuth && token) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|auth/verify-email|auth/reset-password).*)",
  ],
};
