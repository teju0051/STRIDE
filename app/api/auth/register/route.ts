import { NextRequest, NextResponse } from "next/server";
import {
  getDashboardPathForRole,
  getSessionCookieOptions,
  isHttpsRequest,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/session";
import {
  hashPassword,
  logActivity,
  mutateStore,
  toPublicUser,
} from "@/lib/serverStore";
import { UserAccount } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Full name must be at least 2 characters." },
        { status: 400 },
      );
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 },
      );
    }
    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 },
      );
    }

    const result = mutateStore((store) => {
      const existing = store.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        return {
          error: "An account with this email already exists. Please sign in.",
          status: 409 as const,
        };
      }

      const nextNum = 170 + store.students.length;
      const studentId = `STU-${nextNum}`;
      const uid = `usr-stu-${Date.now()}`;

      // Security: Self-registration ALWAYS assigns the least-privilege "student" role.
      // Never accept role from client input.
      const newUser: UserAccount = {
        uid,
        name,
        email,
        role: "student",
        status: "active",
        studentId,
        cohort: "CS-101",
        department: "Computer Science",
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      };
      store.users.push(newUser);

      // Seed starter academic profile so the newly registered student has their own record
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
        updatedBy: "System Enrollment",
      });

      store.notifications.unshift({
        id: `NOTIF-${Date.now()}`,
        userId: uid,
        studentId,
        title: "Welcome to STRIDE",
        message: `Your student portal is ready. Your anonymized student ID is ${studentId}.`,
        category: "system",
        read: false,
        createdAt: new Date().toISOString(),
      });

      logActivity(store, {
        actorUid: uid,
        actorName: name,
        actorRole: "student",
        action: "STUDENT_CREATED",
        details: `New student registered (${studentId}) via self-registration.`,
        target: email,
      });

      return { user: toPublicUser(newUser), status: 201 as const };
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
        cohort: user.cohort,
        department: user.department,
        mode: "local",
      },
      60 * 60 * 24 * 7,
    );

    const response = NextResponse.json(
      {
        user,
        redirectTo: getDashboardPathForRole(user.role),
      },
      { status: 201 },
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getSessionCookieOptions(true, isHttpsRequest(request)),
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to create account." },
      { status: 500 },
    );
  }
}
