import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { readStore } from "@/lib/serverStore";
import { classifyStudent } from "@/lib/ruleEngine";

export async function GET() {
  const { session, error } = await requireApiRole(["student"]);
  if (error) return error;

  const store = readStore();
  const targetStudentId = session.studentId;
  const student = targetStudentId
    ? store.students.find((s) => s.id === targetStudentId)
    : undefined;

  if (!student) {
    return NextResponse.json(
      { error: "No academic record linked to your account yet." },
      { status: 404 },
    );
  }

  const classified = classifyStudent(student, store.rules);
  const notifications = store.notifications.filter(
    (n) => n.userId === session.uid || n.studentId === student.id,
  );
  const mentoringRecords = store.mentoringRecords.filter(
    (m) => m.studentId === student.id,
  );

  // Security: return strictly the logged-in student's own record only
  return NextResponse.json({
    student: classified,
    rules: store.rules,
    notifications,
    mentoringRecords,
    profile: {
      uid: session.uid,
      name: session.name,
      email: session.email,
      role: session.role,
      studentId: student.id,
      cohort: student.cohort,
      department: session.department || "Computer Science",
    },
  });
}
