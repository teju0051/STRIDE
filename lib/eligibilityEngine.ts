export type EligibilityStatus =
  | "Eligible"
  | "Not Eligible"
  | "Pending Verification"
  | "Progress Required";

export interface StudentAcademicSnapshot {
  student_id: string;
  attendance: number;
  internal_marks: number;
  practical_marks: number;
  theory_marks: number;
  ssc_pct: number;
  hsc_pct: number;
  diploma_pct?: number | null;
  ug_aggregate: number;
  cgpa: number;
  active_backlogs: number;
  course: string;
  department: string;
  skills: string[];
  certifications: string[];
  verified: boolean;
}

export interface EvaluationOutput {
  status: EligibilityStatus;
  eligibility_source: "Institutional" | "Official" | "Unverified";
  failed_criteria: string[];
  recommended_actions: string[];
  verification_status: "Verified" | "Pending Verification" | "Unverified";
}

/** 1. University Examination Eligibility (Faculty-Defined Rules) */
export function evaluateUniversityExam(
  student: StudentAcademicSnapshot,
  rule: {
    min_attendance: number;
    min_internal_marks: number;
    min_practical_marks: number;
    min_theory_marks: number;
    min_aggregate: number;
    min_cgpa: number;
    require_all_compulsory_pass: boolean;
  },
): EvaluationOutput {
  if (!student.verified) {
    return {
      status: "Pending Verification",
      eligibility_source: "Institutional",
      failed_criteria: [
        "Academic records have not been verified by faculty yet.",
      ],
      recommended_actions: [
        "Contact your class coordinator to verify your academic profile.",
      ],
      verification_status: "Pending Verification",
    };
  }

  const failed: string[] = [];
  const actions: string[] = [];

  if (student.attendance < rule.min_attendance) {
    failed.push(
      `Your attendance is ${student.attendance}%, whereas the minimum requirement is ${rule.min_attendance}%.`,
    );
    actions.push(
      `Attend upcoming lectures to raise attendance to at least ${rule.min_attendance}%.`,
    );
  }
  if (student.internal_marks < rule.min_internal_marks) {
    failed.push(
      `Internal marks (${student.internal_marks}%) are below the minimum ${rule.min_internal_marks}%.`,
    );
    actions.push(
      "Submit pending internal assessments or apply for remedial tests.",
    );
  }
  if (student.practical_marks < rule.min_practical_marks) {
    failed.push(
      `Practical marks (${student.practical_marks}%) are below the minimum ${rule.min_practical_marks}%.`,
    );
    actions.push(
      "Complete lab journals and schedule a practical re-evaluation.",
    );
  }
  if (student.theory_marks < rule.min_theory_marks) {
    failed.push(
      `Theory marks (${student.theory_marks}%) are below the minimum ${rule.min_theory_marks}%.`,
    );
    actions.push("Revise core theory units with your faculty mentor.");
  }
  if (student.ug_aggregate < rule.min_aggregate) {
    failed.push(
      `Aggregate percentage (${student.ug_aggregate}%) is below the minimum ${rule.min_aggregate}%.`,
    );
    actions.push(
      "Focus on upcoming unit tests to improve your overall aggregate.",
    );
  }
  if (rule.min_cgpa > 0 && student.cgpa < rule.min_cgpa) {
    failed.push(
      `CGPA (${student.cgpa}) is below the minimum ${rule.min_cgpa}.`,
    );
    actions.push("Improve semester grades to meet the CGPA threshold.");
  }
  if (rule.require_all_compulsory_pass && student.active_backlogs > 0) {
    failed.push(
      `You have ${student.active_backlogs} active backlog(s); all compulsory subjects must be passed.`,
    );
    actions.push(
      "Clear active ATKT/backlogs in the upcoming supplementary exam.",
    );
  }

  return {
    status: failed.length === 0 ? "Eligible" : "Not Eligible",
    eligibility_source: "Institutional",
    failed_criteria: failed,
    recommended_actions:
      actions.length > 0
        ? actions
        : [
            "All university exam criteria met. Download hall ticket when released.",
          ],
    verification_status: "Verified",
  };
}

/** 2. Competitive / Higher-Ed Exam Eligibility */
export function evaluateCompetitiveExam(
  student: StudentAcademicSnapshot,
  exam: {
    eligibility_type: "Institutional" | "Official" | "Unverified";
    is_verified: boolean;
    criteria: {
      min_aggregate?: number;
      min_cgpa?: number;
      required_degrees?: string[];
    };
  },
): EvaluationOutput {
  if (!exam.is_verified || exam.eligibility_type === "Unverified") {
    return {
      status: "Pending Verification",
      eligibility_source: "Unverified",
      failed_criteria: [
        "Official examination criteria are marked as unverified.",
      ],
      recommended_actions: [
        "Verify official notification directly on the examination authority portal.",
      ],
      verification_status: "Unverified",
    };
  }

  const failed: string[] = [];
  const actions: string[] = [];
  const c = exam.criteria || {};

  if (c.min_aggregate && student.ug_aggregate < c.min_aggregate) {
    failed.push(
      `Current aggregate (${student.ug_aggregate}%) is below the required ${c.min_aggregate}%.`,
    );
    actions.push(
      `Target at least ${c.min_aggregate}% aggregate before graduation.`,
    );
  }
  if (c.min_cgpa && student.cgpa < c.min_cgpa) {
    failed.push(
      `Current CGPA (${student.cgpa}) is below the required ${c.min_cgpa}.`,
    );
    actions.push(`Raise CGPA to ${c.min_cgpa} in remaining semesters.`);
  }
  if (
    c.required_degrees &&
    c.required_degrees.length > 0 &&
    !c.required_degrees.some(
      (d) => d.toLowerCase() === student.course.toLowerCase(),
    )
  ) {
    failed.push(
      `Your course (${student.course}) does not match required degrees: ${c.required_degrees.join(", ")}.`,
    );
    actions.push(
      "Check bridge courses or alternative postgraduate entrance exams.",
    );
  }

  return {
    status: failed.length === 0 ? "Eligible" : "Progress Required",
    eligibility_source: exam.eligibility_type,
    failed_criteria: failed,
    recommended_actions:
      actions.length > 0
        ? actions
        : [
            "You meet the official academic criteria. Start mock test preparation.",
          ],
    verification_status: "Verified",
  };
}

/** 3. Campus Placement Eligibility (Company-Specific Criteria) */
export function evaluatePlacement(
  student: StudentAcademicSnapshot,
  company: {
    company_name: string;
    eligible_courses: string[];
    eligible_departments: string[];
    min_ssc: number;
    min_hsc: number;
    min_diploma: number;
    min_ug_aggregate: number;
    min_cgpa: number;
    max_active_backlogs: number;
    min_attendance: number;
  },
): EvaluationOutput {
  if (!student.verified) {
    return {
      status: "Pending Verification",
      eligibility_source: "Institutional",
      failed_criteria: [
        "Placement profile is pending verification by the placement cell.",
      ],
      recommended_actions: [
        "Contact your faculty or placement coordinator to verify your marks.",
      ],
      verification_status: "Pending Verification",
    };
  }

  const failed: string[] = [];
  const actions: string[] = [];

  if (
    company.eligible_departments.length > 0 &&
    !company.eligible_departments.some(
      (d) => d.toLowerCase() === student.department.toLowerCase(),
    )
  ) {
    failed.push(
      `Department (${student.department}) is not in eligible departments.`,
    );
  }
  if (student.ssc_pct < company.min_ssc) {
    failed.push(
      `SSC percentage (${student.ssc_pct}%) is below the minimum requirement of ${company.min_ssc}%.`,
    );
  }
  if (student.diploma_pct != null && company.min_diploma > 0) {
    if (student.diploma_pct < company.min_diploma) {
      failed.push(
        `Diploma percentage (${student.diploma_pct}%) is below ${company.min_diploma}%.`,
      );
    }
  } else if (student.hsc_pct < company.min_hsc) {
    failed.push(
      `HSC percentage (${student.hsc_pct}%) is below the minimum requirement of ${company.min_hsc}%.`,
    );
  }
  if (student.ug_aggregate < company.min_ug_aggregate) {
    failed.push(
      `Graduation aggregate (${student.ug_aggregate}%) is below ${company.min_ug_aggregate}%.`,
    );
    actions.push("Improve upcoming semester scores to meet placement cutoffs.");
  }
  if (company.min_cgpa > 0 && student.cgpa < company.min_cgpa) {
    failed.push(
      `CGPA (${student.cgpa}) is below the minimum ${company.min_cgpa}.`,
    );
  }
  if (student.active_backlogs > company.max_active_backlogs) {
    failed.push(
      `Active backlogs (${student.active_backlogs}) exceed maximum permitted (${company.max_active_backlogs}).`,
    );
    actions.push("Clear active backlogs to unlock campus placement drives.");
  }
  if (
    company.min_attendance > 0 &&
    student.attendance < company.min_attendance
  ) {
    failed.push(
      `Attendance (${student.attendance}%) is below ${company.min_attendance}%.`,
    );
  }

  return {
    status: failed.length === 0 ? "Eligible" : "Not Eligible",
    eligibility_source: "Institutional",
    failed_criteria: failed,
    recommended_actions:
      actions.length > 0
        ? actions
        : [
            `Review the job description for ${company.company_name} and submit your application before the deadline.`,
          ],
    verification_status: "Verified",
  };
}
