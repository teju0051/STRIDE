import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password, fullName, role, batchName, studentCode } =
      body as {
        email: string;
        password: string;
        fullName: string;
        role: "faculty" | "student";
        batchName?: string;
        studentCode?: string;
      };

    if (!email || !password || !fullName || !role) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 },
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Missing SUPABASE_SERVICE_ROLE_KEY in .env.local" },
        { status: 500 },
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        role,
        full_name: fullName.trim(),
        batch_name: batchName || null,
        student_code: studentCode || null,
      },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Failed to create user." },
        { status: 400 },
      );
    }

    // Sync profile row
    await supabaseAdmin.from("profiles").upsert({
      id: data.user.id,
      email: cleanEmail,
      role,
      full_name: fullName.trim(),
      batch_name: batchName || null,
      student_code: studentCode || null,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: cleanEmail,
        role,
        full_name: fullName.trim(),
        batch_name: batchName || null,
        student_code: studentCode || null,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 },
    );
  }
}
