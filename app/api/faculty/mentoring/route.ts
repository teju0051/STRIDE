import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { logActivity, mutateStore, readStore } from "@/lib/serverStore";
import { MentoringRecord, MentoringStatus } from "@/types";

export async function GET() {
  const { error } = await requireApiRole(["faculty"]);
  if (error) return error;

  const store = readStore();
  return NextResponse.json({
    records: store.mentoringRecords,
    studentIds: store.students.map((s) => s.id),
  });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiRole(["faculty"]);
  if (error) return error;

  try {
    const body = await request.json();
    const studentId = String(body?.studentId || "").trim().toUpperCase();
    const date =
      String(body?.date || "").trim() ||
      new Date().toISOString().slice(0, 10);
    const concern = String(body?.concern || "").trim();
    const suggestedAction = String(body?.suggestedAction || "").trim();
    const status = (
      ["Pending", "In Progress", "Resolved"].includes(body?.status)
        ? body.status
        : "Pending"
    ) as MentoringStatus;

    if (!studentId || !concern || !suggestedAction) {
      return NextResponse.json(
        { error: "Student ID, academic concern, and suggested action are required." },
        { status: 400 },
      );
    }

    const created = mutateStore((store) => {
      const student = store.students.find((s) => s.id === studentId);
      if (!student) return null;

      const record: MentoringRecord = {
        id: `MNT-${Date.now().toString().slice(-5)}`,
        studentId,
        facultyUid: session.uid,
        facultyName: session.name,
        date,
        concern,
        suggestedAction,
        status,
        createdAt: new Date().toISOString(),
      };
      store.mentoringRecords.unshift(record);

      student.mentoringNotes.unshift({
        id: record.id,
        date: new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        mentor: session.name,
        note: concern,
        actionItem: suggestedAction,
      });

      const studentUser = store.users.find((u) => u.studentId === studentId);
      store.notifications.unshift({
        id: `NOTIF-${Date.now()}`,
        userId: studentUser?.uid,
        studentId,
        title: "New Faculty Mentoring Note",
        message: `${session.name}: ${suggestedAction}`,
        category: "mentoring",
        read: false,
        createdAt: new Date().toISOString(),
      });

      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action: "MENTORING_LOGGED",
        details: `Logged mentoring record for ${studentId} (${status}).`,
        target: studentId,
      });

      return record;
    });

    if (!created) {
      return NextResponse.json(
        { error: `Student "${studentId}" was not found.` },
        { status: 404 },
      );
    }

    return NextResponse.json({ record: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create mentoring record." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const { session, error } = await requireApiRole(["faculty"]);
  if (error) return error;

  try {
    const body = await request.json();
    const id = String(body?.id || "");
    const status = body?.status as MentoringStatus;

    if (!id || !["Pending", "In Progress", "Resolved"].includes(status)) {
      return NextResponse.json(
        { error: "Valid mentoring record id and status are required." },
        { status: 400 },
      );
    }

    const updated = mutateStore((store) => {
      const rec = store.mentoringRecords.find((r) => r.id === id);
      if (!rec) return null;
      rec.status = status;
      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action: "MENTORING_UPDATED",
        details: `Updated mentoring follow-up for ${rec.studentId} to ${status}.`,
        target: rec.id,
      });
      return rec;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Mentoring record not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ record: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update mentoring record." },
      { status: 500 },
    );
  }
}
