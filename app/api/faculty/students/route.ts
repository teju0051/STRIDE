import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { logActivity, mutateStore, readStore } from "@/lib/serverStore";
import {
  classifyAllStudents,
  classifyStudent,
  computeCohortAnalytics,
} from "@/lib/ruleEngine";
import { StudentRecord, SubjectScore } from "@/types";

export async function GET() {
  const { error } = await requireApiRole(["faculty"]);
  if (error) return error;

  const store = readStore();
  const classified = classifyAllStudents(store.students, store.rules);
  const analytics = computeCohortAnalytics(classified);

  return NextResponse.json({
    students: classified,
    analytics,
    rules: store.rules,
    mentoringRecords: store.mentoringRecords,
    datasets: store.datasets,
  });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiRole(["faculty"]);
  if (error) return error;

  try {
    const body = await request.json();
    const id = String(body?.id || "")
      .trim()
      .toUpperCase();
    const cohort = String(body?.cohort || "CS-101").trim() || "CS-101";
    const attendance = Number(body?.attendance);
    const examMarks = Number(body?.examMarks);
    const assignmentCompletion = Number(body?.assignmentCompletion);
    const subjectName = String(body?.subject || "").trim();

    if (!id || !/^[A-Z0-9_-]{3,20}$/.test(id)) {
      return NextResponse.json(
        {
          error:
            "Student ID is required (3–20 letters, digits, hyphens, or underscores).",
        },
        { status: 400 },
      );
    }
    for (const [label, val] of [
      ["Attendance", attendance],
      ["Examination marks", examMarks],
      ["Assignment completion", assignmentCompletion],
    ] as const) {
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        return NextResponse.json(
          { error: `${label} must be a number between 0 and 100.` },
          { status: 400 },
        );
      }
    }

    const attR = Math.round(attendance);
    const marksR = Math.round(examMarks);
    const assignR = Math.round(assignmentCompletion);

    const t1 = Number.isFinite(Number(body?.test1))
      ? Math.max(0, Math.min(100, Math.round(Number(body.test1))))
      : marksR;
    const t2 = Number.isFinite(Number(body?.test2))
      ? Math.max(0, Math.min(100, Math.round(Number(body.test2))))
      : marksR;
    const t3 = Number.isFinite(Number(body?.test3))
      ? Math.max(0, Math.min(100, Math.round(Number(body.test3))))
      : marksR;

    const subjects: SubjectScore[] = subjectName
      ? [
          {
            code:
              subjectName
                .replace(/[^A-Za-z0-9]/g, "")
                .slice(0, 6)
                .toUpperCase() || "SUBJ-1",
            name: subjectName,
            attendance: attR,
            marks: marksR,
            assignments: assignR,
          },
        ]
      : [
          {
            code: "CS-201",
            name: "Data Structures",
            attendance: Math.max(0, Math.min(100, attR - 2)),
            marks: Math.max(0, Math.min(100, marksR - 2)),
            assignments: assignR,
          },
          {
            code: "CS-202",
            name: "Database Systems",
            attendance: Math.max(0, Math.min(100, attR + 1)),
            marks: Math.max(0, Math.min(100, marksR + 2)),
            assignments: assignR,
          },
          {
            code: "MA-205",
            name: "Math & Algorithms",
            attendance: Math.max(0, Math.min(100, attR - 1)),
            marks: Math.max(0, Math.min(100, marksR - 3)),
            assignments: Math.max(0, Math.min(100, assignR - 1)),
          },
          {
            code: "OS-204",
            name: "Operating Systems",
            attendance: Math.max(0, Math.min(100, attR + 2)),
            marks: Math.max(0, Math.min(100, marksR + 3)),
            assignments: Math.max(0, Math.min(100, assignR + 2)),
          },
        ];

    const saved = mutateStore((store) => {
      const existingIdx = store.students.findIndex((s) => s.id === id);
      const record: StudentRecord = {
        id,
        cohort,
        attendance: attR,
        examMarks: marksR,
        assignmentCompletion: assignR,
        recentTests: [t1, t2, t3],
        subjects:
          existingIdx >= 0 && !subjectName
            ? store.students[existingIdx].subjects
            : subjects,
        mentoringNotes:
          existingIdx >= 0 ? store.students[existingIdx].mentoringNotes : [],
        updatedAt: new Date().toISOString(),
        updatedBy: session.name,
      };

      const isUpdate = existingIdx >= 0;
      if (isUpdate) {
        store.students[existingIdx] = record;
      } else {
        store.students.unshift(record);
      }

      const classified = classifyStudent(record, store.rules);
      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action: isUpdate ? "STUDENT_RECORD_UPDATED" : "STUDENT_RECORD_ADDED",
        details: `${isUpdate ? "Updated" : "Added"} ${id} (${attR}% att, ${marksR}% marks, ${assignR}% assign) → ${classified.priority} priority.`,
        target: id,
      });

      return { classified, isUpdate };
    });

    return NextResponse.json(
      {
        student: saved.classified,
        updated: saved.isUpdate,
      },
      { status: saved.isUpdate ? 200 : 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to save student record." },
      { status: 500 },
    );
  }
}
