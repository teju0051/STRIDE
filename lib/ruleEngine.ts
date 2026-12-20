import {
  StudentRecord,
  RuleConfig,
  ClassifiedStudent,
  SupportPriority,
} from "@/types";

export const DEFAULT_RULES: RuleConfig = {
  highAttendanceCutoff: 65,
  highMarksCutoff: 45,
  highAssignmentCutoff: 50,
  moderateAttendanceCutoff: 75,
  moderateMarksCutoff: 60,
  moderateAssignmentCutoff: 75,
  flagDecliningTrend: true,
  declineDropThreshold: 15,
  version: "v2.4",
  updatedAt: "Just now",
  updatedBy: "System Admin",
};

export function evaluateDecliningTrend(tests: [number, number, number]): {
  isDeclining: boolean;
  delta: number;
} {
  const [t1, t2, t3] = tests;
  const delta = t3 - t1;
  const strictlyDropping = t2 < t1 && t3 < t2;
  const sharpDrop = delta <= -15 && t3 < t2;
  return {
    isDeclining: strictlyDropping || sharpDrop,
    delta,
  };
}

export function classifyStudent(
  student: StudentRecord,
  rules: RuleConfig,
): ClassifiedStudent {
  const reasons: string[] = [];
  const { isDeclining, delta } = evaluateDecliningTrend(student.recentTests);

  const lowAttHigh = student.attendance < rules.highAttendanceCutoff;
  const lowMarksHigh = student.examMarks < rules.highMarksCutoff;
  const lowAssignHigh =
    student.assignmentCompletion < rules.highAssignmentCutoff;

  const lowAttMod = student.attendance < rules.moderateAttendanceCutoff;
  const lowMarksMod = student.examMarks < rules.moderateMarksCutoff;
  const lowAssignMod =
    student.assignmentCompletion < rules.moderateAssignmentCutoff;

  if (lowAttHigh) {
    reasons.push(
      `Attendance ${student.attendance}% < ${rules.highAttendanceCutoff}%`,
    );
  }
  if (lowMarksHigh) {
    reasons.push(
      `Exam marks ${student.examMarks}% < ${rules.highMarksCutoff}%`,
    );
  }
  if (lowAssignHigh) {
    reasons.push(
      `Assignments ${student.assignmentCompletion}% < ${rules.highAssignmentCutoff}%`,
    );
  }

  const trendFlagged = rules.flagDecliningTrend && isDeclining;
  if (trendFlagged) {
    reasons.push(`Declining 3-test trend (${delta}%)`);
  }

  let priority: SupportPriority = "Low";

  if (lowAttHigh || lowMarksHigh || (lowAssignHigh && trendFlagged)) {
    priority = "High";
  } else if (lowAttMod || lowMarksMod || lowAssignMod || trendFlagged) {
    priority = "Moderate";
    if (reasons.length === 0) {
      reasons.push("Borderline metrics requiring check-in");
    }
  } else {
    reasons.push("Meeting attendance, marks & assignment benchmarks");
  }

  // Transparent 0-100 risk index (decision-support indicator only)
  const attDeficit = Math.max(0, 85 - student.attendance) * 0.4;
  const marksDeficit = Math.max(0, 75 - student.examMarks) * 0.45;
  const assignDeficit = Math.max(0, 85 - student.assignmentCompletion) * 0.25;
  const trendPenalty = trendFlagged ? 15 : 0;
  const riskScore = Math.min(
    100,
    Math.round(attDeficit + marksDeficit + assignDeficit + trendPenalty),
  );

  const weakestSubject = [...student.subjects].sort(
    (a, b) => a.marks - b.marks,
  )[0];
  const suggestedAction =
    priority === "High"
      ? `Schedule 1-on-1 faculty advising & peer tutoring for ${weakestSubject?.name ?? "core subjects"}; review attendance barriers.`
      : priority === "Moderate"
        ? `Assign targeted practice set for ${weakestSubject?.name ?? "key modules"} and re-check in 2 weeks.`
        : "Maintain current study cadence; invite to optional peer-mentor circle.";

  return {
    ...student,
    priority,
    riskScore,
    decliningTrend: trendFlagged,
    trendDelta: delta,
    reasons,
    suggestedAction,
  };
}

export function classifyAllStudents(
  students: StudentRecord[],
  rules: RuleConfig,
): ClassifiedStudent[] {
  return students.map((s) => classifyStudent(s, rules));
}
