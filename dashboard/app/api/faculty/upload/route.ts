import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { logActivity, mutateStore } from "@/lib/serverStore";
import { classifyAllStudents, computeCohortAnalytics } from "@/lib/ruleEngine";
import { DatasetEntry, StudentRecord } from "@/types";

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiRole(["faculty"]);
  if (error) return error;

  try {
    const body = await request.json();
    const filename = String(body?.filename || "uploaded_records.csv").trim();
    const incoming = Array.isArray(body?.records) ? body.records : [];
    const totalRows = Number(body?.totalRows ?? incoming.length);
    const errorCount = Math.max(0, Number(body?.errorCount ?? 0));

    if (incoming.length === 0) {
      return NextResponse.json(
        { error: "No valid student records provided for import." },
        { status: 400 },
      );
    }

    const sanitized: StudentRecord[] = [];
    for (const row of incoming) {
      const id = String(row?.id || "").trim().toUpperCase();
      const att = Number(row?.attendance);
      const marks = Number(row?.examMarks);
      const assign = Number(row?.assignmentCompletion);
      if (
        !id ||
        !/^[A-Z0-9_-]{3,20}$/.test(id) ||
        !Number.isFinite(att) ||
        att < 0 ||
        att > 100 ||
        !Number.isFinite(marks) ||
        marks < 0 ||
        marks > 100 ||
        !Number.isFinite(assign) ||
        assign < 0 ||
        assign > 100
      ) {
        continue;
      }
      const rt = Array.isArray(row?.recentTests) && row.recentTests.length === 3
        ? ([
            Math.max(0, Math.min(100, Math.round(Number(row.recentTests[0]) || marks))),
            Math.max(0, Math.min(100, Math.round(Number(row.recentTests[1]) || marks))),
            Math.max(0, Math.min(100, Math.round(Number(row.recentTests[2]) || marks))),
          ] as [number, number, number])
        : ([Math.round(marks), Math.round(marks), Math.round(marks)] as [
            number,
            number,
            number,
          ]);

      sanitized.push({
        id,
        cohort: String(row?.cohort || "CS-101").trim() || "CS-101",
        attendance: Math.round(att),
        examMarks: Math.round(marks),
        assignmentCompletion: Math.round(assign),
        recentTests: rt,
        subjects: Array.isArray(row?.subjects) ? row.subjects : [],
        mentoringNotes: [],
        updatedAt: new Date().toISOString(),
        updatedBy: session.name,
      });
    }

    if (sanitized.length === 0) {
      return NextResponse.json(
        { error: "All provided rows failed server-side validation." },
        { status: 400 },
      );
    }

    const result = mutateStore((store) => {
      let inserted = 0;
      let updated = 0;

      for (const rec of sanitized) {
        const idx = store.students.findIndex((s) => s.id === rec.id);
        if (idx >= 0) {
          store.students[idx] = {
            ...rec,
            mentoringNotes: store.students[idx].mentoringNotes || [],
            subjects:
              rec.subjects.length > 0
                ? rec.subjects
                : store.students[idx].subjects,
          };
          updated++;
        } else {
          store.students.unshift(rec);
          inserted++;
        }
      }

      const dataset: DatasetEntry = {
        id: `DS-${String(store.datasets.length + 1).padStart(3, "0")}`,
        filename,
        uploadedBy: session.uid,
        uploaderName: session.name,
        rowCount: Math.max(totalRows, sanitized.length + errorCount),
        validCount: sanitized.length,
        errorCount,
        status: errorCount > 0 ? "partial" : "processed",
        uploadedAt: new Date().toISOString(),
      };
      store.datasets.unshift(dataset);

      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action: "DATASET_UPLOADED",
        details: `Uploaded ${filename}: ${inserted} new, ${updated} updated, ${errorCount} skipped.`,
        target: dataset.id,
      });

      const classified = classifyAllStudents(store.students, store.rules);
      const analytics = computeCohortAnalytics(classified);

      return {
        dataset,
        inserted,
        updated,
        totalStudents: store.students.length,
        analytics,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to process CSV dataset." },
      { status: 500 },
    );
  }
}
