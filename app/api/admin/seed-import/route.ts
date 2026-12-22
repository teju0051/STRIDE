  import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type RawSeedRow = Record<string, unknown>;

function normalizeKey(key: string): string {
  return key
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeRow(raw: RawSeedRow): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw || {})) {
    const nk = normalizeKey(k);
    if (nk) out[nk] = v;
  }
  return out;
}

function pickString(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (val === undefined || val === null) continue;
    const str = String(val).trim();
    if (str !== "") return str;
  }
  return "";
}

function pickRaw(row: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return val;
    }
  }
  return undefined;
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
  const cleanBatch = (batch || "GEN")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "");
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "ST";
  return `${cleanBatch || "GEN"}-${String(seq).padStart(3, "0")}-${initials}`;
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
  if (typeof val === "number") {
    return Number.isFinite(val) ? Math.min(100, Math.max(0, val)) : 0;
  }
  const cleaned = String(val ?? "")
    .replace(/%/g, "")
    .replace(/,/g, "")
    .trim();
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}

function dedupeByKey<T>(items: T[], getKey: (item: T) => string): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    const key = getKey(item);
    if (!key) continue;
    map.set(key, item);
  }
  return Array.from(map.values());
}

async function listAllAuthUsers(
  adminClient: SupabaseClient,
): Promise<Map<string, string>> {
  const byEmail = new Map<string, string>();
  const perPage = 1000;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) break;
    const users = data?.users || [];
    for (const u of users) {
      if (u.email) byEmail.set(u.email.toLowerCase(), u.id);
    }
    if (users.length < perPage) break;
  }
  return byEmail;
}

async function upsertProfilesSafely(
  adminClient: SupabaseClient,
  rows: Record<string, unknown>[],
  label: string,
  errors: string[],
): Promise<number> {
  const deduped = dedupeByKey(rows, (r) => String(r.id || ""));
  if (deduped.length === 0) return 0;

  const { error: batchErr } = await adminClient
    .from("profiles")
    .upsert(deduped, { onConflict: "id" });

  if (!batchErr) return deduped.length;

  let saved = 0;
  const fallbackErrors: string[] = [];
  for (const row of deduped) {
    const id = String(row.id || "");
    const email = String(row.email || "").toLowerCase();
    const { error: rowErr } = await adminClient
      .from("profiles")
      .upsert(row, { onConflict: "id" });
    if (!rowErr) {
      saved += 1;
      continue;
    }

    // If a profile row already exists for this email under a different auth ID,
    // update its role/name/batch/student_code instead of leaving nulls behind.
    if (email) {
      const { id: _ignoredId, ...updateFields } = row;
      void _ignoredId;
      const { error: updErr, data: updData } = await adminClient
        .from("profiles")
        .update(updateFields)
        .eq("email", email)
        .select("id");
      if (!updErr && updData && updData.length > 0) {
        saved += 1;
        continue;
      }
    }

    // Retry updating strictly by id
    if (id) {
      const { id: _id, ...updateFields } = row;
      void _id;
      const { error: idUpdErr, data: idUpdData } = await adminClient
        .from("profiles")
        .update(updateFields)
        .eq("id", id)
        .select("id");
      if (!idUpdErr && idUpdData && idUpdData.length > 0) {
        saved += 1;
        continue;
      }
    }

    fallbackErrors.push(`${label} (${email || id}): ${rowErr.message}`);
  }

  if (fallbackErrors.length > 0) {
    errors.push(
      `${label} batch failed (${batchErr.message}); ${saved}/${deduped.length} saved. First error: ${fallbackErrors[0]}`,
    );
  }
  return saved;
}

async function upsertStudentRecordsSafely(
  adminClient: SupabaseClient,
  rows: Record<string, unknown>[],
  errors: string[],
): Promise<number> {
  const deduped = dedupeByKey(rows, (r) =>
    String(r.id || "")
      .trim()
      .toUpperCase(),
  );
  if (deduped.length === 0) return 0;

  const { error: batchErr } = await adminClient
    .from("students")
    .upsert(deduped, { onConflict: "id" });

  if (!batchErr) return deduped.length;

  let saved = 0;
  const fallbackErrors: string[] = [];
  for (const row of deduped) {
    const id = String(row.id || "");
    const { error: rowErr } = await adminClient
      .from("students")
      .upsert(row, { onConflict: "id" });
    if (!rowErr) {
      saved += 1;
    } else {
      fallbackErrors.push(`student ${id}: ${rowErr.message}`);
    }
  }

  if (fallbackErrors.length > 0) {
    errors.push(
      `students batch failed (${batchErr.message}); ${saved}/${deduped.length} saved. First error: ${fallbackErrors[0]}`,
    );
  }
  return saved;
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
      students?: RawSeedRow[];
      faculty?: RawSeedRow[];
    };

    const rawStudentsInput = Array.isArray(body.students) ? body.students : [];
    const rawFacultyInput = Array.isArray(body.faculty) ? body.faculty : [];

    const studentsInput = rawStudentsInput
      .map(normalizeRow)
      .filter((r) => Object.keys(r).length > 0);
    const facultyInput = rawFacultyInput
      .map(normalizeRow)
      .filter((r) => Object.keys(r).length > 0);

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
      const fullName =
        pickString(f, ["faculty_name", "full_name", "name", "teacher_name"]) ||
        "Faculty";
      const email = (
        pickString(f, [
          "email",
          "faculty_email",
          "teacher_email",
          "email_id",
        ]) || slugEmailFromName(fullName)
      )
        .trim()
        .toLowerCase();
      if (!email) continue;
      const batch = (
        pickString(f, [
          "batch_name",
          "batch",
          "cohort",
          "dept",
          "department",
          "dept_batch",
          "class",
        ]) || "GENERAL"
      )
        .trim()
        .toUpperCase();
      const existing = facultyMap.get(email) ?? {
        faculty_name: fullName,
        email,
        default_password:
          pickString(f, ["default_password", "password"]) || "Faculty@121",
        batch_name: batch,
        subjects: new Set<string>(),
      };
      const rawSubj = pickRaw(f, ["subjects", "subject", "courses", "course"]);
      const subList = Array.isArray(rawSubj)
        ? rawSubj.map((x) => String(x).trim()).filter(Boolean)
        : String(rawSubj || "")
            .split(/[|,;]+/)
            .map((x) => x.trim())
            .filter(Boolean);
      for (const sub of subList) existing.subjects.add(sub);
      facultyMap.set(email, existing);
    }

    for (const s of studentsInput) {
      const facEmail = pickString(s, ["faculty_email", "teacher_email"])
        .trim()
        .toLowerCase();
      const facName = pickString(s, [
        "faculty_name",
        "teacher_name",
        "faculty",
        "teacher",
      ]);
      if (!facEmail && !facName) continue;
      const resolvedEmail = facEmail || slugEmailFromName(facName);
      const resolvedName = facName || nameFromEmail(resolvedEmail);
      const batch = (
        pickString(s, [
          "batch_name",
          "batch",
          "cohort",
          "dept",
          "department",
          "dept_batch",
          "class",
        ]) || "GENERAL"
      )
        .trim()
        .toUpperCase();
      const existing = facultyMap.get(resolvedEmail) ?? {
        faculty_name: resolvedName,
        email: resolvedEmail,
        default_password: "Faculty@121",
        batch_name: batch,
        subjects: new Set<string>(),
      };
      const subj = pickString(s, ["subject", "subject_name", "course"]);
      if (subj) existing.subjects.add(subj);
      facultyMap.set(resolvedEmail, existing);
    }

    const normalizedFaculty = Array.from(facultyMap.values());

    // Preload all existing Auth users (paginated) and existing profile IDs by email
    const existingAuthByEmail = await listAllAuthUsers(adminClient);
    const { data: existingProfilesData } = await adminClient
      .from("profiles")
      .select("id, email");
    const existingProfileIdByEmail = new Map<string, string>();
    for (const p of existingProfilesData || []) {
      if (p.email && p.id) {
        existingProfileIdByEmail.set(String(p.email).toLowerCase(), String(p.id));
      }
    }

    const ensureAuthUser = async (
      email: string,
      password: string,
      fullName: string,
      role: "faculty" | "student",
      extraMeta?: { batch_name?: string; student_code?: string | null },
    ): Promise<string> => {
      const cleanEmail = email.toLowerCase();
      const existingId =
        existingAuthByEmail.get(cleanEmail) ||
        existingProfileIdByEmail.get(cleanEmail);
      if (existingId) return existingId;

      const { data: created, error: createErr } =
        await adminClient.auth.admin.createUser({
          email: cleanEmail,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            role,
            batch_name: extraMeta?.batch_name || null,
            student_code: extraMeta?.student_code || null,
          },
        });

      if (!createErr && created.user) {
        existingAuthByEmail.set(cleanEmail, created.user.id);
        return created.user.id;
      }

      // If user already registered in Auth, look them up instead of failing
      const msg = (createErr?.message || "").toLowerCase();
      if (msg.includes("already") || msg.includes("registered")) {
        const refreshed = await listAllAuthUsers(adminClient);
        const foundId = refreshed.get(cleanEmail);
        if (foundId) {
          existingAuthByEmail.set(cleanEmail, foundId);
          return foundId;
        }
      }

      throw new Error(
        createErr?.message || `Failed to provision auth for ${cleanEmail}`,
      );
    };

    // 1. Ensure batches exist
    const batchSet = new Set<string>();
    for (const f of normalizedFaculty) {
      if (f.batch_name) batchSet.add(f.batch_name);
    }
    for (const s of studentsInput) {
      const b = pickString(s, [
        "batch_name",
        "batch",
        "cohort",
        "dept",
        "department",
        "dept_batch",
        "class",
      ]).toUpperCase();
      batchSet.add(b || "GENERAL");
    }

    let batchesUpserted = 0;
    if (batchSet.size > 0) {
      const batchRows = Array.from(batchSet).map((name) => ({ name }));
      const { error: bErr } = await adminClient
        .from("batches")
        .upsert(batchRows, { onConflict: "name" });
      if (!bErr) {
        batchesUpserted = batchRows.length;
      } else {
        // Fallback when `name` doesn't have a unique constraint
        const { data: existingBatches } = await adminClient
          .from("batches")
          .select("name");
        const existingNames = new Set(
          (existingBatches || []).map((b) => String(b.name).toUpperCase()),
        );
        const missingBatches = batchRows.filter(
          (b) => !existingNames.has(b.name.toUpperCase()),
        );
        if (missingBatches.length > 0) {
          const { error: insErr } = await adminClient
            .from("batches")
            .insert(missingBatches);
          if (insErr) {
            errors.push(`batches: ${insErr.message}`);
          } else {
            batchesUpserted = missingBatches.length;
          }
        } else {
          batchesUpserted = existingNames.size;
        }
      }
    }

    // 2. Provision faculty auth users + profiles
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
        { batch_name: f.batch_name },
      );
      return { f, authId };
    });

    for (const res of facResults) {
      if (res.status === "rejected") {
        errors.push(`faculty auth: ${String(res.reason)}`);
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

    const facultySaved = await upsertProfilesSafely(
      adminClient,
      facultyProfiles,
      "faculty profiles",
      errors,
    );

    // 3. Ensure subjects exist
    const subjectRowsToInsert: {
      name: string;
      batch_name: string;
      faculty_email: string;
      faculty_name: string;
    }[] = [];
    const seenSubjectKeys = new Set<string>();

    for (const s of studentsInput) {
      const batch = (
        pickString(s, [
          "batch_name",
          "batch",
          "cohort",
          "dept",
          "department",
          "dept_batch",
          "class",
        ]) || "GENERAL"
      ).toUpperCase();
      const subj =
        pickString(s, ["subject", "subject_name", "course"]) || "General";
      const key = `${batch}::${subj.toLowerCase()}`;
      if (!seenSubjectKeys.has(key)) {
        seenSubjectKeys.add(key);
        const mapped = facultyEmailByBatchSubject.get(key);
        subjectRowsToInsert.push({
          name: subj,
          batch_name: batch,
          faculty_email: (
            pickString(s, ["faculty_email", "teacher_email"]) ||
            mapped?.email ||
            normalizedFaculty[0]?.email ||
            "faculty@zentech.in"
          )
            .trim()
            .toLowerCase(),
          faculty_name:
            pickString(s, ["faculty_name", "teacher_name", "faculty"]) ||
            mapped?.name ||
            normalizedFaculty[0]?.faculty_name ||
            "Assigned Faculty",
        });
      }
    }

    let subjectsAdded = 0;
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
        if (subErr) {
          errors.push(`subjects: ${subErr.message}`);
        } else {
          subjectsAdded = missingSubjects.length;
        }
      }
    }

    // 4. Prepare students (normalized headers + guaranteed unique IDs & emails)
    const studentProfiles: Record<string, unknown>[] = [];
    const studentRecords: Record<string, unknown>[] = [];
    const batchSeq = new Map<string, number>();

    const preparedStudents = studentsInput.map((s) => {
      const rawEmail = pickString(s, [
        "email",
        "student_email",
        "email_id",
        "mail",
      ]).toLowerCase();
      const rawId = pickString(s, [
        "student_id",
        "student_code",
        "roll_no",
        "roll_number",
        "id",
        "code",
      ]);
      const fullName =
        pickString(s, [
          "student_name",
          "full_name",
          "name",
          "student",
        ]) ||
        (rawEmail ? nameFromEmail(rawEmail) : "") ||
        rawId ||
        "Student";
      const batch = (
        pickString(s, [
          "batch_name",
          "batch",
          "cohort",
          "dept",
          "department",
          "dept_batch",
          "class",
        ]) || "GENERAL"
      ).toUpperCase();
      const nextSeq = (batchSeq.get(batch) || 0) + 1;
      batchSeq.set(batch, nextSeq);

      const studentId = (
        rawId || makeStudentId(batch, nextSeq, fullName)
      )
        .trim()
        .toUpperCase();
      const email = rawEmail || slugEmailFromName(fullName);
      const password =
        pickString(s, ["default_password", "password"]) || "Student@121";
      const subject =
        pickString(s, ["subject", "subject_name", "course"]) || "General";

      const attendance = numOrZero(
        pickRaw(s, [
          "attendance",
          "attendance_pct",
          "attendance_percent",
          "attendance_percentage",
          "att",
        ]),
      );
      const test1 = numOrZero(
        pickRaw(s, ["test1", "test_1", "t1", "quiz1", "quiz_1"]),
      );
      const test2 = numOrZero(
        pickRaw(s, ["test2", "test_2", "t2", "quiz2", "quiz_2"]),
      );
      const rawTest3 = pickRaw(s, [
        "test3",
        "test_3",
        "t3",
        "quiz3",
        "quiz_3",
      ]);
      const rawExamMarks = pickRaw(s, [
        "exam_marks",
        "marks",
        "final_marks",
        "score",
        "exam_score",
        "latest_marks",
      ]);
      const resolvedTest3 =
        rawTest3 !== undefined ? numOrZero(rawTest3) : numOrZero(rawExamMarks);

      const rawAssignments = pickRaw(s, [
        "assignments",
        "assignment",
        "assignment_completion",
        "homework",
        "homework_completion",
        "hw",
      ]);
      const resolvedAssignments = numOrZero(rawAssignments);

      return {
        fullName,
        batch,
        subject,
        studentId,
        email,
        password,
        attendance,
        test1,
        test2,
        test3: resolvedTest3,
        assignments: resolvedAssignments,
      };
    });

    // Deduplicate auth provisioning by email so duplicate rows in CSV don't race
    const uniqueStudentsByEmail = new Map<
      string,
      (typeof preparedStudents)[number]
    >();
    for (const item of preparedStudents) {
      if (!uniqueStudentsByEmail.has(item.email)) {
        uniqueStudentsByEmail.set(item.email, item);
      }
    }

    const authIdByEmail = new Map<string, string>();
    const stuAuthResults = await runInChunks(
      Array.from(uniqueStudentsByEmail.values()),
      5,
      async (item) => {
        const authId = await ensureAuthUser(
          item.email,
          item.password,
          item.fullName,
          "student",
          { batch_name: item.batch, student_code: item.studentId },
        );
        return { email: item.email, authId };
      },
    );

    for (const res of stuAuthResults) {
      if (res.status === "rejected") {
        errors.push(`student auth: ${String(res.reason)}`);
        continue;
      }
      authIdByEmail.set(res.value.email, res.value.authId);
    }

    for (const item of preparedStudents) {
      const authId = authIdByEmail.get(item.email);
      if (authId) {
        studentProfiles.push({
          id: authId,
          email: item.email,
          role: "student",
          full_name: item.fullName,
          batch_name: item.batch,
          student_code: item.studentId,
        });
      }

      studentRecords.push({
        id: item.studentId,
        subject: item.subject,
        batch_name: item.batch,
        student_email: item.email,
        attendance: item.attendance,
        test1: item.test1,
        test2: item.test2,
        test3: item.test3,
        assignments: item.assignments,
        status: "Active",
      });
    }

    const studentProfilesSaved = await upsertProfilesSafely(
      adminClient,
      studentProfiles,
      "student profiles",
      errors,
    );

    const studentRecordsSaved = await upsertStudentRecordsSafely(
      adminClient,
      studentRecords,
      errors,
    );

    const { error: auditErr } = await adminClient.from("audit_logs").insert({
      actor_email: callerProfile?.email || callerEmail || "admin",
      action: "SEED_IMPORT",
      target: `faculty:${facultySaved},profiles:${studentProfilesSaved},records:${studentRecordsSaved},batches:${batchesUpserted}`,
    });
    if (auditErr) errors.push(`audit_logs: ${auditErr.message}`);

    return NextResponse.json({
      ok: studentRecordsSaved > 0 || facultySaved > 0 || errors.length === 0,
      batchesUpserted,
      subjectsAdded,
      facultyProvisioned: facultySaved,
      studentsProvisioned: studentProfilesSaved,
      studentRecordsSaved,
      totalErrors: errors.length,
      errors: errors.slice(0, 20),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Seed import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
