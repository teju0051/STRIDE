import { NextRequest, NextResponse } from "next/server";
import {
  getDashboardPathForRole,
  getSessionCookieOptions,
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/session";
import { logActivity, mutateStore, toPublicUser } from "@/lib/serverStore";
import { UserAccount } from "@/types";

/**
 * Exchanges a Firebase client Auth identity for a server-signed HttpOnly session cookie.
 * Security: ALWAYS looks up the authoritative role from the trusted server database.
 * New/unknown accounts are strictly provisioned with the least-privilege "student" role.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const idToken = String(body?.idToken || "");
    if (!idToken) {
      return NextResponse.json(
        { error: "Missing Firebase ID token." },
        { status: 400 },
      );
    }

    // Verify Firebase ID token via Firebase Identity Toolkit REST API when API key is configured
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Firebase Auth is not configured on this server." },
        { status: 503 },
      );
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: "Invalid or expired Firebase authentication token." },
        { status: 401 },
      );
    }

    const verifyData = await verifyRes.json();
    const fbUser = verifyData?.users?.[0];
    if (!fbUser?.email) {
      return NextResponse.json(
        { error: "Could not verify Firebase user email." },
        { status: 401 },
      );
    }

    const email = String(fbUser.email).toLowerCase();
    const name = String(fbUser.displayName || email.split("@")[0]);
    const fbUid = String(fbUser.localId);

    const result = mutateStore((store) => {
      let user = store.users.find((u) => u.email.toLowerCase() === email);
      if (user && user.status === "inactive") {
        return {
          error: "This account has been deactivated. Contact an administrator.",
          status: 403 as const,
        };
      }
      if (!user) {
        const nextNum = 170 + store.students.length;
        const studentId = `STU-${nextNum}`;
        // Security: unknown Firebase sign-ins ALWAYS receive "student" role.
        const newUser: UserAccount = {
          uid: fbUid,
          name,
          email,
          role: "student",
          status: "active",
          studentId,
          cohort: "CS-101",
          department: "Computer Science",
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        };
        store.users.push(newUser);
        store.students.push({
          id: studentId,
          cohort: "CS-101",
          attendance: 82,
          examMarks: 74,
          assignmentCompletion: 85,
          recentTests: [70, 72, 74],
          subjects: [
            { code: "CS-201", name: "Data Structures", attendance: 80, marks: 72, assignments: 84 },
            { code: "CS-202", name: "Database Systems", attendance: 84, marks: 76, assignments: 86 },
            { code: "MA-205", name: "Math & Algorithms", attendance: 79, marks: 71, assignments: 82 },
            { code: "OS-204", name: "Operating Systems", attendance: 85, marks: 77, assignments: 88 },
          ],
          mentoringNotes: [],
          updatedAt: new Date().toISOString(),
          updatedBy: "Firebase Enrollment",
        });
        user = newUser;
      } else {
        user.lastLoginAt = new Date().toISOString();
      }

      logActivity(store, {
        actorUid: user.uid,
        actorName: user.name,
        actorRole: user.role,
        action: `${user.role.toUpperCase()}_LOGIN`,
        details: `${user.name} signed in via Firebase Auth.`,
        target: user.email,
      });

      return { user: toPublicUser(user), status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const { user } = result;
    const token = await signSessionToken(
      {
        uid: user.uid,
        email: user.email,
        name: user.name,
        role: user.role,
        studentId: user.studentId,
        facultyId: user.facultyId,
        cohort: user.cohort,
        department: user.department,
        assignedSubjects: user.assignedSubjects,
        mode: "firebase",
      },
      60 * 60 * 24 * 7,
    );

    const response = NextResponse.json({
      user,
      redirectTo: getDashboardPathForRole(user.role),
    });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(true, isHttpsRequest(request)),
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to complete Firebase session verification." },
      { status: 500 },
    );
  }
}
