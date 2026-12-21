import { NextRequest, NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  getDashboardPathForRole,
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/session";
import {
  logActivity,
  mutateStore,
  toPublicUser,
  verifyPassword,
} from "@/lib/serverStore";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const rememberMe = Boolean(body?.rememberMe ?? true);

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 },
      );
    }

    const result = mutateStore((store) => {
      const user = store.users.find((u) => u.email.toLowerCase() === email);
      if (!user) return { error: "Invalid email or password.", status: 401 as const };
      if (user.status === "inactive") {
        return {
          error: "This account has been deactivated. Contact an administrator.",
          status: 403 as const,
        };
      }
      if (!verifyPassword(password, user.passwordHash)) {
        return { error: "Invalid email or password.", status: 401 as const };
      }

      user.lastLoginAt = new Date().toISOString();
      logActivity(store, {
        actorUid: user.uid,
        actorName: user.name,
        actorRole: user.role,
        action: `${user.role.toUpperCase()}_LOGIN`,
        details: `${user.name} signed in via portal credentials.`,
        target: user.email,
      });

      return { user: toPublicUser(user), status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const { user } = result;
    const ttl = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 12;
    const token = await signSessionToken(
      {
        uid: user.uid,
        email: user.email,
        name: user.name,
        role: user.role, // Authoritative role from trusted DB only
        studentId: user.studentId,
        facultyId: user.facultyId,
        cohort: user.cohort,
        department: user.department,
        assignedSubjects: user.assignedSubjects,
        mode: "local",
      },
      ttl,
    );

    const response = NextResponse.json({
      user,
      redirectTo: getDashboardPathForRole(user.role),
    });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(rememberMe, isHttpsRequest(request)),
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to process login request." },
      { status: 500 },
    );
  }
}
