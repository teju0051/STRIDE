import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { UserRole } from "@/types";

const ROLE_ROUTE_GUARDS: { prefix: string; role: UserRole }[] = [
  { prefix: "/student", role: "student" },
  { prefix: "/faculty", role: "faculty" },
  { prefix: "/admin", role: "admin" },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matchedGuard = ROLE_ROUTE_GUARDS.find(
    (g) => pathname === g.prefix || pathname.startsWith(`${g.prefix}/`),
  );

  if (!matchedGuard) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.role !== matchedGuard.role) {
    const unauthorizedUrl = new URL("/unauthorized", request.url);
    unauthorizedUrl.searchParams.set("required", matchedGuard.role);
    unauthorizedUrl.searchParams.set("current", session.role);
    unauthorizedUrl.searchParams.set("attempted", pathname);
    return NextResponse.redirect(unauthorizedUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/student/:path*", "/faculty/:path*", "/admin/:path*"],
};
