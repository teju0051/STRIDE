import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SessionUser, UserRole } from "@/types";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { readStore } from "@/lib/serverStore";

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;

  // Cross-check active status in trusted user store when present
  const store = readStore();
  const userRecord = store.users.find((u) => u.uid === session.uid);
  if (userRecord && userRecord.status === "inactive") {
    return null;
  }
  if (userRecord) {
    return {
      ...session,
      name: userRecord.name,
      role: userRecord.role, // Always trust DB role over cookie if changed by admin!
      studentId: userRecord.studentId,
      facultyId: userRecord.facultyId,
      cohort: userRecord.cohort,
      department: userRecord.department,
      assignedSubjects: userRecord.assignedSubjects,
    };
  }
  return session;
}

export async function requireApiRole(
  allowedRoles: UserRole[],
): Promise<
  | { session: SessionUser; error: null }
  | { session: null; error: NextResponse }
> {
  const session = await getServerSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 },
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      session: null,
      error: NextResponse.json(
        {
          error: `Forbidden. This endpoint requires one of: ${allowedRoles.join(", ")}. Your role is "${session.role}".`,
        },
        { status: 403 },
      ),
    };
  }
  return { session, error: null };
}
