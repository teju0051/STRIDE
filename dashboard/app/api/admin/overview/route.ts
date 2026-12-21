import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { readStore, toPublicUser } from "@/lib/serverStore";
import { classifyAllStudents, computeCohortAnalytics } from "@/lib/ruleEngine";

export async function GET() {
  const { error } = await requireApiRole(["admin"]);
  if (error) return error;

  const store = readStore();
  const classified = classifyAllStudents(store.students, store.rules);
  const analytics = computeCohortAnalytics(classified);
  const users = store.users.map(toPublicUser);

  const totalRegisteredStudents = users.filter((u) => u.role === "student").length;
  const totalFaculty = users.filter((u) => u.role === "faculty").length;
  const totalAdmins = users.filter((u) => u.role === "admin").length;

  return NextResponse.json({
    summary: {
      totalRegisteredStudents,
      totalFaculty,
      totalAdmins,
      totalAcademicRecords: classified.length,
      totalRequiringSupport: analytics.requiringSupport,
      highSupport: analytics.high,
      moderateSupport: analytics.moderate,
      lowSupport: analytics.low,
      avgAttendance: analytics.avgAttendance,
      avgMarks: analytics.avgMarks,
      avgAssignments: analytics.avgAssignments,
    },
    analytics,
    users,
    students: classified,
    datasets: store.datasets,
    activityLogs: store.activityLogs,
    rules: store.rules,
  });
}
