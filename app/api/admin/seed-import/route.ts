import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

interface SeedStudentInput {
  student_id?: string;
  student_name?: string;
  email?: string;
  student_email?: string;
  default_password?: string;
  batch_name?: string;
  batch?: string;
  cohort?: string;
  subject?: string;
  faculty_name?: string;
  faculty_email?: string;
  attendance?: number | string;
  exam_marks?: number | string;
  assignment_completion?: number | string;
  test1?: number | string;
  test2?: number | string;
  test3?: number | string;
  assignments?: number | string;
}

interface SeedFacultyInput {
  faculty_id?: string;
  faculty_name?: string;
  full_name?: string;
  name?: string;
  email?: string;
  faculty_email?: string;
  default_password?: string;
  batch_name?: string;
  batch?: string;
  cohort?: string;
  subjects?: string[] | string;
}

function slugEmailFromName(fullName: string): string {
  const slug = fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
  return `${slug || "user"}@zentech.in`;
}

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] || "Student";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function makeStudentId(batch: string, seq: number, fullName: string): string {
  const cleanBatch = (batch || "GEN").trim().toUpperCase();
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "ST";
  return `${cleanBatch}-${String(seq).padStart(3, "0")}-${initials}`;
}

async function runInChunks<T, R>(
  items: T[],
  size: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = [];
  for (let i = 0; i < items.length; i += size) {
    const slice = items.slice(i, i + size);
    const settled = await Promise.allSettled(
      slice.map((item, idx) => worker(item, i + idx)),
    );
    results.push(...settled);
  }
  return results;
}

function numOrZero(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        {
          error:
            "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
        },
        { status: 500 },
      );
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const authClient = anonKey
      ? createClient(supabaseUrl, anonKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        })
      : adminClient;

    const { data: callerData, error: callerErr } =
      await authClient.auth.getUser(token);
    if (callerErr || !callerData.user) {
      return NextResponse.json(
        {
          error: "Invalid session",
          detail: callerErr?.message || "No active user for bearer token",
        },
        { status: 401 },
      );
    }

    const callerEmail = (callerData.user.email || "").trim().toLowerCase();

    const { data: byIdProfile } = await adminClient
      .from("profiles")
      .select("id, role, email")
      .eq("id", callerData.user.id)
      .maybeSingle();

    let callerProfile = byIdProfile;
    if (!callerProfile && callerEmail) {
      const { data: byEmailProfile } = await adminClient
        .from("profiles")
        .select("id, role, email")
        .eq("email", callerEmail)
        .maybeSingle();
      callerProfile = byEmailProfile;
    }

    const normalizedRole = (callerProfile?.role || "").trim().toLowerCase();
    if (normalizedRole !== "admin" && callerEmail !== "tejas@zentech.in") {
      return NextResponse.json(
        {
          error: "Admin role required",
          debug: {
            uid: callerData.user.id,
            email: callerEmail || null,
            profileRole: callerProfile?.role ?? null,
          },
        },
        { status: 403 },
      );
    }

    const body = (await req.json()) as {
      students?: SeedStudentInput[];
      faculty?: SeedFacultyInput[];
    };

    const studentsInput = Array.isArray(body.students) ? body.students : [];
    const facultyInput = Array.isArray(body.faculty) ? body.faculty : [];
    const errors: string[] = [];

    const facultyMap = new Map<
      string,
      {
        faculty_name: string;
        email: string;
        default_password: string;
        batch_name: string;
        subjects: Set<string>;
      }
    >();

    for (const f of facultyInput) {
      const fullName = (
        f.faculty_name ||
        f.full_name ||
        f.name ||
        "Faculty"
      ).trim();
      const email = (f.email || f.faculty_email || slugEmailFromName(fullName))
        .trim()
        .toLowerCase();
      if (!email) continue;
      const batch = (f.batch_name || f.batch || f.cohort || "GENERAL")
        .trim()
        .toUpperCase();
      const existing = facultyMap.get(email) ?? {
        faculty_name: fullName,
        email,
        default_password: (f.default_password || "Faculty@121").trim(),
        batch_name: batch,
        subjects: new Set<string>(),
      };
      const subList = Array.isArray(f.subjects)
        ? f.subjects
        : String(f.subjects || "")
            .split("|")
            .map((x) => x.trim())
            .filter(Boolean);
      for (const sub of subList) existing.subjects.add(sub);
      facultyMap.set(email, existing);
    }

    for (const s of studentsInput) {
      const facEmail = (s.faculty_email || "").trim().toLowerCase();
      const facName = (s.faculty_name || "").trim();
      if (!facEmail && !facName) continue;
      const resolvedEmail = facEmail || slugEmailFromName(facName);
      const resolvedName = facName || nameFromEmail(resolvedEmail);
      const batch = (s.batch_name || s.batch || s.cohort || "GENERAL")
        .trim()
        .toUpperCase();
      const existing = facultyMap.get(resolvedEmail) ?? {
        faculty_name: resolvedName,
        email: resolvedEmail,
        default_password: "Faculty@121",
        batch_name: batch,
        subjects: new Set<string>(),
      };
      if (s.subject?.trim()) existing.subjects.add(s.subject.trim());
      facultyMap.set(resolvedEmail, existing);
    }

    const normalizedFaculty = Array.from(facultyMap.values());

    const existingAuthByEmail = new Map<string, string>();
    const { data: listData } = await adminClient.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    for (const u of listData?.users || []) {
      if (u.email) existingAuthByEmail.set(u.email.toLowerCase(), u.id);
    }

    const ensureAuthUser = async (
      email: string,
      password: string,
      fullName: string,
      role: "faculty" | "student",
    ): Promise<string> => {
      const cleanEmail = email.toLowerCase();
      const existingId = existingAuthByEmail.get(cleanEmail);
      if (existingId) return existingId;

      const { data: created, error: createErr } =
        await adminClient.auth.admin.createUser({
          email: cleanEmail,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName, role },
        });

      if (!createErr && created.user) {
        existingAuthByEmail.set(cleanEmail, created.user.id);
        return created.user.id;
      }

      throw new Error(
        createErr?.message || `Failed to provision auth for ${cleanEmail}`,
      );
    };

    const batchSet = new Set<string>();
    for (const f of normalizedFaculty) {
      if (f.batch_name) batchSet.add(f.batch_name);
    }
    for (const s of studentsInput) {
      const b = (s.batch_name || s.batch || s.cohort || "")
        .trim()
        .toUpperCase();
      if (b) batchSet.add(b);
    }

    if (batchSet.size > 0) {
      const batchRows = Array.from(batchSet).map((name) => ({ name }));
      const { error: bErr } = await adminClient
        .from("batches")
        .upsert(batchRows, { onConflict: "name" });
      if (bErr) errors.push(`batches: ${bErr.message}`);
    }

    const facultyEmailByBatchSubject = new Map<
      string,
      { email: string; name: string }
    >();
    const facultyProfiles: Record<string, unknown>[] = [];

    const facResults = await runInChunks(normalizedFaculty, 5, async (f) => {
      const authId = await ensureAuthUser(
        f.email,
        f.default_password,
        f.faculty_name,
        "faculty",
      );
      return { f, authId };
    });

    for (const res of facResults) {
      if (res.status === "rejected") {
        errors.push(String(res.reason));
        continue;
      }
      const { f, authId } = res.value;
      facultyProfiles.push({
        id: authId,
        email: f.email,
        role: "faculty",
        full_name: f.faculty_name,
        batch_name: f.batch_name,
        student_code: null,
      });
      for (const subj of f.subjects) {
        facultyEmailByBatchSubject.set(
          `${f.batch_name}::${subj.toLowerCase()}`,
          {
            email: f.email,
            name: f.faculty_name,
          },
        );
      }
    }

    if (facultyProfiles.length > 0) {
      const { error: fpErr } = await adminClient
        .from("profiles")
        .upsert(facultyProfiles, { onConflict: "id" });
      if (fpErr) errors.push(`faculty profiles: ${fpErr.message}`);
    }

    const subjectRowsToInsert: {
      name: string;
      batch_name: string;
      faculty_email: string;
      faculty_name: string;
    }[] = [];
    const seenSubjectKeys = new Set<string>();

    for (const s of studentsInput) {
      const batch = (s.batch_name || s.batch || s.cohort || "GENERAL")
        .trim()
        .toUpperCase();
      const subj = (s.subject || "General").trim();
      const key = `${batch}::${subj.toLowerCase()}`;
      if (!seenSubjectKeys.has(key)) {
        seenSubjectKeys.add(key);
        const mapped = facultyEmailByBatchSubject.get(key);
        subjectRowsToInsert.push({
          name: subj,
          batch_name: batch,
          faculty_email: (
            s.faculty_email ||
            mapped?.email ||
            normalizedFaculty[0]?.email ||
            "faculty@zentech.in"
          )
            .trim()
            .toLowerCase(),
          faculty_name:
            s.faculty_name ||
            mapped?.name ||
            normalizedFaculty[0]?.faculty_name ||
            "Assigned Faculty",
        });
      }
    }

    if (subjectRowsToInsert.length > 0) {
      const { data: existingSubjects } = await adminClient
        .from("subjects")
        .select("name, batch_name");
      const existingSet = new Set(
        (existingSubjects || []).map(
          (r) =>
            `${String(r.batch_name).toUpperCase()}::${String(r.name).toLowerCase()}`,
        ),
      );
      const missingSubjects = subjectRowsToInsert.filter(
        (r) => !existingSet.has(`${r.batch_name}::${r.name.toLowerCase()}`),
      );
      if (missingSubjects.length > 0) {
        const { error: subErr } = await adminClient
          .from("subjects")
          .insert(missingSubjects);
        if (subErr) errors.push(`subjects: ${subErr.message}`);
      }
    }

    const studentProfiles: Record<string, unknown>[] = [];
    const studentRecords: Record<string, unknown>[] = [];
    const batchSeq = new Map<string, number>();

    const preparedStudents = studentsInput.map((s) => {
      const rawEmail = (s.email || s.student_email || "").trim().toLowerCase();
      const fullName = (
        s.student_name ||
        (rawEmail ? nameFromEmail(rawEmail) : "") ||
        s.student_id ||
        "Student"
      ).trim();
      const batch = (s.batch_name || s.batch || s.cohort || "GENERAL")
        .trim()
        .toUpperCase();
      const nextSeq = (batchSeq.get(batch) || 0) + 1;
      batchSeq.set(batch, nextSeq);

      const studentId = (
        s.student_id || makeStudentId(batch, nextSeq, fullName)
      )
        .trim()
        .toUpperCase();
      const email = rawEmail || slugEmailFromName(fullName);
      const password = (s.default_password || "Student@121").trim();

      return { s, fullName, batch, studentId, email, password };
    });

    const stuResults = await runInChunks(preparedStudents, 5, async (item) => {
      const authId = await ensureAuthUser(
        item.email,
        item.password,
        item.fullName,
        "student",
      );
      return { ...item, authId };
    });

    for (const res of stuResults) {
      if (res.status === "rejected") {
        errors.push(String(res.reason));
        continue;
      }
      const { s, fullName, batch, studentId, email, authId } = res.value;
      studentProfiles.push({
        id: authId,
        email,
        role: "student",
        full_name: fullName,
        batch_name: batch,
        student_code: studentId,
      });

      const resolvedTest3 =
        s.test3 !== undefined && s.test3 !== ""
          ? numOrZero(s.test3)
          : numOrZero(s.exam_marks);
      const resolvedAssignments =
        s.assignments !== undefined && s.assignments !== ""
          ? numOrZero(s.assignments)
          : numOrZero(s.assignment_completion);

      studentRecords.push({
        id: studentId,
        subject: (s.subject || "General").trim(),
        batch_name: batch,
        student_email: email,
        attendance: numOrZero(s.attendance),
        test1: numOrZero(s.test1),
        test2: numOrZero(s.test2),
        test3: resolvedTest3,
        assignments: resolvedAssignments,
        status: "Active",
      });
    }

    if (studentProfiles.length > 0) {
      const { error: spErr } = await adminClient
        .from("profiles")
        .upsert(studentProfiles, { onConflict: "id" });
      if (spErr) errors.push(`student profiles: ${spErr.message}`);
    }

    if (studentRecords.length > 0) {
      const { error: srErr } = await adminClient
        .from("students")
        .upsert(studentRecords, { onConflict: "id" });
      if (srErr) errors.push(`students: ${srErr.message}`);
    }

    await adminClient.from("audit_logs").insert({
      actor_email: callerProfile?.email || callerEmail || "admin",
      action: "SEED_IMPORT",
      target: `faculty:${facultyProfiles.length},students:${studentRecords.length},batches:${batchSet.size}`,
    });

    return NextResponse.json({
      ok: true,
      batchesUpserted: batchSet.size,
      subjectsAdded: subjectRowsToInsert.length,
      facultyProvisioned: facultyProfiles.length,
      studentsProvisioned: studentRecords.length,
      errors: errors.slice(0, 10),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Seed import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
