import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { logActivity, mutateStore, readStore } from "@/lib/serverStore";
import { classifyAllStudents, computeCohortAnalytics } from "@/lib/ruleEngine";

export async function GET() {
  const { error } = await requireApiRole(["admin", "faculty"]);
  if (error) return error;

  const store = readStore();
  return NextResponse.json({ rules: store.rules });
}

export async function PUT(request: NextRequest) {
  const { session, error } = await requireApiRole(["admin"]);
  if (error) return error;

  try {
    const body = await request.json();
    const numInRange = (val: unknown, fallback: number) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(0, Math.min(100, Math.round(n)));
    };

    const result = mutateStore((store) => {
      const prev = store.rules;
      const highAttendanceCutoff = numInRange(
        body?.highAttendanceCutoff,
        prev.highAttendanceCutoff,
      );
      const highMarksCutoff = numInRange(
        body?.highMarksCutoff,
        prev.highMarksCutoff,
      );
      const highAssignmentCutoff = numInRange(
        body?.highAssignmentCutoff,
        prev.highAssignmentCutoff,
      );
      const moderateAttendanceCutoff = Math.max(
        highAttendanceCutoff,
        numInRange(body?.moderateAttendanceCutoff, prev.moderateAttendanceCutoff),
      );
      const moderateMarksCutoff = Math.max(
        highMarksCutoff,
        numInRange(body?.moderateMarksCutoff, prev.moderateMarksCutoff),
      );
      const moderateAssignmentCutoff = Math.max(
        highAssignmentCutoff,
        numInRange(body?.moderateAssignmentCutoff, prev.moderateAssignmentCutoff),
      );
      const declineDropThreshold = Math.max(
        5,
        Math.min(50, numInRange(body?.declineDropThreshold, prev.declineDropThreshold)),
      );
      const flagDecliningTrend =
        typeof body?.flagDecliningTrend === "boolean"
          ? body.flagDecliningTrend
          : prev.flagDecliningTrend;

      const curMinor = parseInt(prev.version.split(".")[1] || "4", 10);
      const nextVersion = `v2.${Number.isFinite(curMinor) ? curMinor + 1 : 5}`;

      store.rules = {
        highAttendanceCutoff,
        highMarksCutoff,
        highAssignmentCutoff,
        moderateAttendanceCutoff,
        moderateMarksCutoff,
        moderateAssignmentCutoff,
        flagDecliningTrend,
        declineDropThreshold,
        version: nextVersion,
        updatedAt: new Date().toISOString(),
        updatedBy: session.name,
      };

      logActivity(store, {
        actorUid: session.uid,
        actorName: session.name,
        actorRole: session.role,
        action: "RULES_UPDATED",
        details: `Updated rule thresholds (${nextVersion}): High att<${highAttendanceCutoff}%, marks<${highMarksCutoff}%; Mod att<${moderateAttendanceCutoff}%, marks<${moderateMarksCutoff}%.`,
        target: nextVersion,
      });

      const classified = classifyAllStudents(store.students, store.rules);
      const analytics = computeCohortAnalytics(classified);

      return { rules: store.rules, analytics };
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to update rule configuration." },
      { status: 500 },
    );
  }
}
