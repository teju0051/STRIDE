import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  evaluateUniversityExam,
  evaluatePlacement,
  StudentAcademicSnapshot,
} from "@/lib/eligibilityEngine";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: Request) {
  try {
    const { targetType, targetId } = (await req.json()) as {
      targetType: "university_exam" | "placement";
      targetId: string;
    };

    const [{ data: students }, { data: profiles }] = await Promise.all([
      supabaseAdmin.from("students").select("*"),
      supabaseAdmin.from("student_academic_profiles").select("*"),
    ]);

    const profileMap = new Map((profiles || []).map((p) => [p.student_id, p]));

    let ruleRow: Record<string, unknown> | null = null;
    if (targetType === "university_exam") {
      const { data } = await supabaseAdmin
        .from("university_exam_rules")
        .select("*")
        .eq("id", targetId)
        .single();
      ruleRow = data;
    } else {
      const { data } = await supabaseAdmin
        .from("placement_opportunities")
        .select("*")
        .eq("id", targetId)
        .single();
      ruleRow = data;
    }

    if (!ruleRow) {
      return NextResponse.json(
        { error: "Target rule/company not found" },
        { status: 404 },
      );
    }

    const evaluationsToInsert = [];
    const notificationsToInsert = [];

    for (const s of students || []) {
      const prof = profileMap.get(s.id);
      const snapshot: StudentAcademicSnapshot = {
        student_id: s.id,
        attendance: Number(s.attendance ?? 0),
        internal_marks: Number(s.test1 ?? 0),
        practical_marks: Number(s.assignments ?? 0),
        theory_marks: Number(s.test3 ?? 0),
        ssc_pct: Number(prof?.ssc_pct ?? 0),
        hsc_pct: Number(prof?.hsc_pct ?? 0),
        diploma_pct: prof?.diploma_pct ?? null,
        ug_aggregate: Number(prof?.ug_aggregate ?? s.test3 ?? 0),
        cgpa: Number(prof?.cgpa ?? 0),
        active_backlogs: Number(prof?.active_backlogs ?? 0),
        course: prof?.course ?? "B.Sc. IT",
        department: prof?.department ?? s.batch_name ?? "IT",
        skills: prof?.skills ?? [],
        certifications: prof?.certifications ?? [],
        verified: Boolean(prof?.verified ?? true),
      };

      const result =
        targetType === "university_exam"
          ? evaluateUniversityExam(snapshot, ruleRow as never)
          : evaluatePlacement(snapshot, ruleRow as never);

      const targetName =
        targetType === "university_exam"
          ? String(ruleRow.exam_name)
          : String(ruleRow.company_name);

      evaluationsToInsert.push({
        student_id: s.id,
        target_type: targetType,
        target_id: targetId,
        target_name: targetName,
        status: result.status,
        eligibility_source: result.eligibility_source,
        criteria_applied: ruleRow,
        failed_criteria: result.failed_criteria,
        recommended_actions: result.recommended_actions,
        verification_status: result.verification_status,
        rule_version: Number(ruleRow.version ?? 1),
      });

      const msg =
        result.status === "Eligible"
          ? `Congratulations! You are eligible for ${targetName}.`
          : result.status === "Pending Verification"
            ? `Your eligibility for ${targetName} is pending verification. Please contact your coordinator.`
            : `Not Eligible for ${targetName}. Reason: ${result.failed_criteria[0] || "Criteria not met."}`;

      notificationsToInsert.push({
        student_id: s.id,
        category: targetType === "placement" ? "placement" : "exam",
        title:
          targetType === "placement"
            ? `Placement Eligibility Update — ${targetName}`
            : `Exam Eligibility Update — ${targetName}`,
        message: msg,
        status_badge: result.status,
      });
    }

    if (evaluationsToInsert.length > 0) {
      await supabaseAdmin
        .from("eligibility_evaluations")
        .insert(evaluationsToInsert);
      await supabaseAdmin.from("notifications").insert(notificationsToInsert);
    }

    return NextResponse.json({
      evaluated: evaluationsToInsert.length,
      target: targetType,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Evaluation failed" },
      { status: 500 },
    );
  }
}
