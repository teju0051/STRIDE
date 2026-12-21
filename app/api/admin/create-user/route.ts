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
    const cleanName = fullName.trim();
    const cleanBatch = batchName ? batchName.trim() : null;
    const cleanCode = studentCode ? studentCode.trim().toUpperCase() : null;

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        role,
        full_name: cleanName,
        batch_name: cleanBatch,
        student_code: cleanCode,
      },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Failed to create user." },
        { status: 400 },
      );
    }

    // Sync profile row (handle existing trigger-created rows safely)
    const profileRow = {
      id: data.user.id,
      email: cleanEmail,
      role,
      full_name: cleanName,
      batch_name: cleanBatch,
      student_code: cleanCode,
    };

    const { error: upsertErr } = await supabaseAdmin
      .from("profiles")
      .upsert(profileRow, { onConflict: "id" });

    let profileError: string | null = null;
    if (upsertErr) {
      const { id: _id, ...updateFields } = profileRow;
      void _id;
      const { error: byIdErr, data: byIdData } = await supabaseAdmin
        .from("profiles")
        .update(updateFields)
        .eq("id", data.user.id)
        .select("id");

      if (byIdErr || !byIdData || byIdData.length === 0) {
        const { error: byEmailErr } = await supabaseAdmin
          .from("profiles")
          .update(updateFields)
          .eq("email", cleanEmail);
        if (byEmailErr) profileError = byEmailErr.message;
      }
    }

    return NextResponse.json({
      success: true,
      profileError,
      user: profileRow,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 },
    );
  }
}
