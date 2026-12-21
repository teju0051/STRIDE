import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/authGuard";
import { mutateStore } from "@/lib/serverStore";

export async function PATCH(request: NextRequest) {
  const { session, error } = await requireApiRole(["student"]);
  if (error) return error;

  try {
    const body = await request.json();
    const id = String(body?.id || "");
    const read = Boolean(body?.read);
    const markAll = Boolean(body?.markAll);

    const updated = mutateStore((store) => {
      let count = 0;
      for (const n of store.notifications) {
        const belongsToStudent =
          n.userId === session.uid ||
          (session.studentId && n.studentId === session.studentId);
        if (!belongsToStudent) continue;
        if (markAll || n.id === id) {
          n.read = markAll ? true : read;
          count++;
        }
      }
      return count;
    });

    return NextResponse.json({ updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update notification." },
      { status: 400 },
    );
  }
}
