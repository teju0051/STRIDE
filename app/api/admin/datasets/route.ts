import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { logActivity, mutateStore, readStore } from "@/lib/serverStore";

export async function GET() {
  const { error } = await requireApiRole(["admin"]);
  if (error) return error;

  const store = readStore();
  return NextResponse.json({
    datasets: store.datasets,
    studentCount: store.students.length,
  });
}

export async function DELETE(request: NextRequest) {
  const { session, error } = await requireApiRole(["admin"]);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const studentId = String(searchParams.get("studentId") || "")
      .trim()
      .toUpperCase();
    if (!studentId) {
      return NextResponse.json(
        { error: "studentId query parameter is required." },
        { status: 400 },
      );
    }

    const deleted = mutateStore((store) => {
      const idx = store.students.findIndex((s) => s.id === studentId);
      if (idx < 0) return false;
      store.students.splice(idx, 1);
      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action: "RECORD_DELETED",
        details: `Removed academic record ${studentId} during dataset maintenance.`,
        target: studentId,
      });
      return true;
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Academic record not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ deleted: studentId });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete academic record." },
      { status: 500 },
    );
  }
}
