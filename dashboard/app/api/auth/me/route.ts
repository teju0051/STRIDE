import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/authGuard";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  return NextResponse.json({ user: session });
}
