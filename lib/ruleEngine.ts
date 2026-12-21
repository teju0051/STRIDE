export type SupportPriority = "High" | "Moderate" | "Low";

export interface RuleConfig {
  highAttendanceBelow: number;
  highMarksBelow: number;
  highAssignmentsBelow: number;
  modAttendanceBelow: number;
  modMarksBelow: number;
  modAssignmentsBelow: number;
  dropAlertPoints: number;
}

export const DEFAULT_RULES: RuleConfig = {
  highAttendanceBelow: 65,
  highMarksBelow: 50,
  highAssignmentsBelow: 60,
  modAttendanceBelow: 75,
  modMarksBelow: 65,
  modAssignmentsBelow: 75,
  dropAlertPoints: 10,
};

export interface StudentMetricInput {
  id: string;
  subject?: string;
  batch_name?: string;
  student_email?: string | null;
  attendance: number;
  test1: number;
  test2: number;
  test3: number;
  assignments: number;
  status?: string;
}

export interface ClassifiedStudent extends StudentMetricInput {
  priority: SupportPriority;
  reason: string;
  summaryReason?: string;
  mentoringAction: string;
  isDeclining: boolean;
  scoreDrop: number;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function normalizeRules(
  partial?: Partial<RuleConfig> | null,
): RuleConfig {
  return {
    highAttendanceBelow:
      partial?.highAttendanceBelow ?? DEFAULT_RULES.highAttendanceBelow,
    highMarksBelow: partial?.highMarksBelow ?? DEFAULT_RULES.highMarksBelow,
    highAssignmentsBelow:
      partial?.highAssignmentsBelow ?? DEFAULT_RULES.highAssignmentsBelow,
    modAttendanceBelow:
      partial?.modAttendanceBelow ?? DEFAULT_RULES.modAttendanceBelow,
    modMarksBelow: partial?.modMarksBelow ?? DEFAULT_RULES.modMarksBelow,
    modAssignmentsBelow:
      partial?.modAssignmentsBelow ?? DEFAULT_RULES.modAssignmentsBelow,
    dropAlertPoints: partial?.dropAlertPoints ?? DEFAULT_RULES.dropAlertPoints,
  };
}

export function classifyStudent(
  student: StudentMetricInput,
  rawRules?: Partial<RuleConfig> | null,
): ClassifiedStudent {
  const rules = normalizeRules(rawRules);

  const attendance = clampPct(student.attendance);
  const test1 = clampPct(student.test1);
  const test2 = clampPct(student.test2);
  const test3 = clampPct(student.test3);
  const assignments = clampPct(student.assignments);

  const hasHomework = assignments > 0;
  const scoreDrop = test2 > 0 ? Math.max(0, test2 - test3) : 0;
  const isDeclining = scoreDrop >= rules.dropAlertPoints;

  const isHigh =
    attendance < rules.highAttendanceBelow ||
    test3 < rules.highMarksBelow ||
    (hasHomework && assignments < rules.highAssignmentsBelow);

  const isModerate =
    !isHigh &&
    (attendance < rules.modAttendanceBelow ||
      test3 < rules.modMarksBelow ||
      (hasHomework && assignments < rules.modAssignmentsBelow) ||
      isDeclining);

  const priority: SupportPriority = isHigh
    ? "High"
    : isModerate
      ? "Moderate"
      : "Low";

  let reason = "All metrics on track";
  let mentoringAction =
    "Maintain current study pace; no extra intervention required.";

  if (isHigh) {
    if (attendance < rules.highAttendanceBelow) {
      reason = `Attendance ${attendance}% < ${rules.highAttendanceBelow}%`;
    } else if (test3 < rules.highMarksBelow) {
      reason = `Marks ${test3}% < ${rules.highMarksBelow}%`;
    } else {
      reason = `Homework ${assignments}% < ${rules.highAssignmentsBelow}%`;
    }
    mentoringAction =
      "Schedule 1-on-1 faculty mentoring within 48 hours and assign a 2-week recovery plan.";
  } else if (isModerate) {
    reason = isDeclining
      ? `Dropped ${scoreDrop}% (T2→T3)`
      : `Watch (${attendance}% att / ${test3}% marks)`;
    mentoringAction =
      "Pair with a peer study group and monitor attendance before the next test.";
  }

  return {
    ...student,
    attendance,
    test1,
    test2,
    test3,
    assignments,
    priority,
    reason,
    summaryReason: reason,
    mentoringAction,
    isDeclining,
    scoreDrop,
  };
}

export function classifyStudents(
  students: StudentMetricInput[],
  rawRules?: Partial<RuleConfig> | null,
): ClassifiedStudent[] {
  const rules = normalizeRules(rawRules);
  return students.map((student) => classifyStudent(student, rules));
}
