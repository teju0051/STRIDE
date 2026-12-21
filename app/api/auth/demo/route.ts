import { NextRequest, NextResponse } from "next/server";
import {
  getDashboardPathForRole,
  getSessionCookieOptions,
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/session";
import { logActivity, mutateStore, toPublicUser } from "@/lib/serverStore";
import { UserRole } from "@/types";

const DEMO_EMAIL_BY_ROLE: Record<UserRole, string> = {
  student: "demo.student@stride.edu",
  faculty: "demo.faculty@stride.edu",
  admin: "demo.admin@stride.edu",
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const requested = String(body?.role || "").toLowerCase() as UserRole;

    if (!["student", "faculty", "admin"].includes(requested)) {
      return NextResponse.json(
        { error: "Invalid demo role requested." },
        { status: 400 },
      );
    }

    const demoEmail = DEMO_EMAIL_BY_ROLE[requested];
    const result = mutateStore((store) => {
      const user = store.users.find(
        (u) => u.email.toLowerCase() === demoEmail.toLowerCase(),
      );
      if (!user) return null;
      if (user.status === "inactive") {
        user.status = "active";
      }
      user.lastLoginAt = new Date().toISOString();
      logActivity(store, {
        actorUid: user.uid,
        actorName: user.name,
        actorRole: user.role,
        action: `${user.role.toUpperCase()}_LOGIN`,
        details: `${user.name} accessed the ${user.role} portal via hackathon demo mode.`,
        target: user.email,
      });
      return toPublicUser(user);
    });

    if (!result) {
      return NextResponse.json(
        { error: "Demo account not available." },
        { status: 404 },
      );
    }

    const token = await signSessionToken(
      {
        uid: result.uid,
        email: result.email,
        name: result.name,
        role: result.role,
        studentId: result.studentId,
        facultyId: result.facultyId,
        cohort: result.cohort,
        department: result.department,
        assignedSubjects: result.assignedSubjects,
        mode: "demo",
      },
      60 * 60 * 24,
    );

    const response = NextResponse.json({
      user: result,
      redirectTo: getDashboardPathForRole(result.role),
    });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(true, isHttpsRequest(request)),
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to start demo session." },
      { status: 500 },
    );
  }
}
