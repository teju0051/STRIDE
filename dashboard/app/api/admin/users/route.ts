import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import {
  hashPassword,
  logActivity,
  mutateStore,
  readStore,
  toPublicUser,
} from "@/lib/serverStore";
import { AccountStatus, UserAccount, UserRole } from "@/types";

export async function GET() {
  const { error } = await requireApiRole(["admin"]);
  if (error) return error;

  const store = readStore();
  return NextResponse.json({
    users: store.users.map(toPublicUser),
  });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiRole(["admin"]);
  if (error) return error;

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const role = String(body?.role || "student").toLowerCase() as UserRole;
    const cohort = String(body?.cohort || "CS-101").trim();
    const department = String(body?.department || "Computer Science").trim();
    const password = String(body?.password || "Stride@2026");
    const assignedSubjects = Array.isArray(body?.assignedSubjects)
      ? body.assignedSubjects.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(body?.assignedSubjects || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    if (!name || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid name and email are required." },
        { status: 400 },
      );
    }
    if (!["student", "faculty", "admin"].includes(role)) {
      return NextResponse.json(
        { error: "Role must be student, faculty, or admin." },
        { status: 400 },
      );
    }

    const result = mutateStore((store) => {
      if (store.users.some((u) => u.email.toLowerCase() === email)) {
        return {
          error: "A user with this email already exists.",
          status: 409 as const,
        };
      }

      const studentId =
        role === "student"
          ? String(body?.studentId || `STU-${170 + store.students.length}`)
              .trim()
              .toUpperCase()
          : undefined;
      const facultyId =
        role === "faculty"
          ? `FAC-${101 + store.users.filter((u) => u.role === "faculty").length}`
          : undefined;

      const user: UserAccount = {
        uid: `usr-${role}-${Date.now()}`,
        name,
        email,
        role,
        status: "active",
        studentId,
        facultyId,
        cohort: role === "student" ? cohort : undefined,
        department,
        assignedSubjects: role === "faculty" ? assignedSubjects : undefined,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      store.users.unshift(user);

      if (role === "student" && studentId && !store.students.some((s) => s.id === studentId)) {
        store.students.unshift({
          id: studentId,
          cohort,
          attendance: 80,
          examMarks: 72,
          assignmentCompletion: 82,
          recentTests: [70, 71, 72],
          subjects: [
            { code: "CS-201", name: "Data Structures", attendance: 79, marks: 70, assignments: 80 },
            { code: "CS-202", name: "Database Systems", attendance: 82, marks: 74, assignments: 84 },
            { code: "MA-205", name: "Math & Algorithms", attendance: 78, marks: 69, assignments: 79 },
            { code: "OS-204", name: "Operating Systems", attendance: 81, marks: 75, assignments: 85 },
          ],
          mentoringNotes: [],
          updatedAt: new Date().toISOString(),
          updatedBy: session.name,
        });
      }

      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action:
          role === "faculty"
            ? "FACULTY_CREATED"
            : role === "student"
              ? "STUDENT_CREATED"
              : "ADMIN_CREATED",
        details: `Created ${role} account for ${name} (${email}).`,
        target: email,
      });

      return { user: toPublicUser(user), status: 201 as const };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create user account." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const { session, error } = await requireApiRole(["admin"]);
  if (error) return error;

  try {
    const body = await request.json();
    const uid = String(body?.uid || "");
    if (!uid) {
      return NextResponse.json(
        { error: "User uid is required." },
        { status: 400 },
      );
    }

    const updated = mutateStore((store) => {
      const user = store.users.find((u) => u.uid === uid);
      if (!user) return null;

      if (body?.status === "active" || body?.status === "inactive") {
        // Prevent admin from deactivating themselves
        if (user.uid === session.uid && body.status === "inactive") {
          return { error: "You cannot deactivate your own admin account." };
        }
        user.status = body.status as AccountStatus;
      }
      if (typeof body?.cohort === "string" && body.cohort.trim()) {
        const nextCohort = body.cohort.trim();
        user.cohort = nextCohort;
        if (user.studentId) {
          const st = store.students.find((s) => s.id === user.studentId);
          if (st) st.cohort = nextCohort;
        }
      }
      if (typeof body?.department === "string" && body.department.trim()) {
        user.department = body.department.trim();
      }
      if (Array.isArray(body?.assignedSubjects)) {
        user.assignedSubjects = body.assignedSubjects
          .map((s: unknown) => String(s).trim())
          .filter(Boolean);
      }

      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action:
          body?.status === "inactive"
            ? "USER_DEACTIVATED"
            : body?.status === "active"
              ? "USER_ACTIVATED"
              : "USER_UPDATED",
        details: `Updated account settings for ${user.name} (${user.role}).`,
        target: user.email,
      });

      return { user: toPublicUser(user) };
    });

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if ("error" in updated) {
      return NextResponse.json({ error: updated.error }, { status: 400 });
    }

    return NextResponse.json({ user: updated.user });
  } catch {
    return NextResponse.json(
      { error: "Unable to update user account." },
      { status: 500 },
    );
  }
}
