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
  updatedAt: new Date("2026-12-18T10:00:00.000Z").toISOString(),
  updatedBy: "Dr. Meera Nair (Admin)",
};

export function evaluateDecliningTrend(
  tests: [number, number, number],
  dropThreshold = 15,
): {
  isDeclining: boolean;
  delta: number;
} {
  const [t1, t2, t3] = tests;
  const delta = t3 - t1;
  const strictlyDropping = t2 < t1 && t3 < t2;
  const sharpDrop = delta <= -dropThreshold && t3 < t2;
  return {
    isDeclining: strictlyDropping || sharpDrop,
    delta,
  };
}

export function buildSummaryReason(
  priority: SupportPriority,
  reasons: string[],
  student: StudentRecord,
  rules: RuleConfig,
): string {
  if (priority === "Low") {
    return "Your support priority is Low because your attendance, examination marks, and assignment completion are all meeting or exceeding the recommended benchmarks.";
  }

  const indicators: string[] = [];
  if (student.attendance < rules.moderateAttendanceCutoff) {
    indicators.push(
      `attendance (${student.attendance}%) is below the recommended ${rules.moderateAttendanceCutoff}% level`,
    );
  }
  if (student.examMarks < rules.moderateMarksCutoff) {
    indicators.push(
      `examination performance (${student.examMarks}%) needs improvement (target ${rules.moderateMarksCutoff}%)`,
    );
  }
  if (student.assignmentCompletion < rules.moderateAssignmentCutoff) {
    indicators.push(
      `assignment completion (${student.assignmentCompletion}%) is below ${rules.moderateAssignmentCutoff}%`,
    );
  }
  if (reasons.some((r) => r.startsWith("Declining 3-test trend"))) {
    indicators.push("recent assessment scores show a declining trend");
  }

  if (indicators.length === 0) {
    return `Your support priority is ${priority} due to borderline academic metrics requiring a supportive check-in.`;
  }

  const joined =
    indicators.length === 1
      ? indicators[0]
      : indicators.length === 2
        ? `${indicators[0]} and ${indicators[1]}`
        : `${indicators.slice(0, -1).join(", ")}, and ${indicators[indicators.length - 1]}`;

  return `Your support priority is ${priority} because your ${joined}.`;
}

export function classifyStudent(
  student: StudentRecord,
  rules: RuleConfig,
): ClassifiedStudent {
  const reasons: string[] = [];
  const { isDeclining, delta } = evaluateDecliningTrend(
    student.recentTests,
    rules.declineDropThreshold,
  );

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
      `Low attendance: ${student.attendance}% < ${rules.highAttendanceCutoff}% cutoff`,
    );
  } else if (lowAttMod) {
    reasons.push(
      `Attendance below target: ${student.attendance}% < ${rules.moderateAttendanceCutoff}%`,
    );
  }

  if (lowMarksHigh) {
    reasons.push(
      `Low exam marks: ${student.examMarks}% < ${rules.highMarksCutoff}% cutoff`,
    );
  } else if (lowMarksMod) {
    reasons.push(
      `Exam marks need improvement: ${student.examMarks}% < ${rules.moderateMarksCutoff}%`,
    );
  }

  if (lowAssignHigh) {
    reasons.push(
      `Incomplete assignments: ${student.assignmentCompletion}% < ${rules.highAssignmentCutoff}% cutoff`,
    );
  } else if (lowAssignMod) {
    reasons.push(
      `Missing assignments: ${student.assignmentCompletion}% < ${rules.moderateAssignmentCutoff}%`,
    );
  }

  const trendFlagged = rules.flagDecliningTrend && isDeclining;
  if (trendFlagged) {
    reasons.push(`Declining 3-test trend (${delta}%)`);
  }

  const highCount = [lowAttHigh, lowMarksHigh, lowAssignHigh].filter(
    Boolean,
  ).length;
  const modCount = [lowAttMod, lowMarksMod, lowAssignMod, trendFlagged].filter(
    Boolean,
  ).length;

  let priority: SupportPriority = "Low";

  if (
    lowAttHigh ||
    lowMarksHigh ||
    (lowAssignHigh && trendFlagged) ||
    highCount >= 2
  ) {
    priority = "High";
    if (highCount >= 2) {
      reasons.push("Multiple academic risk indicators detected");
    }
  } else if (modCount > 0) {
    priority = "Moderate";
    if (reasons.length === 0) {
      reasons.push("Borderline metrics requiring supportive check-in");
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

  const weakestSubject = [...(student.subjects || [])].sort(
    (a, b) => a.marks - b.marks,
  )[0];

  const suggestedAction =
    priority === "High"
      ? `Schedule 1-on-1 faculty advising & peer tutoring for ${weakestSubject?.name ?? "core subjects"}; review attendance and assignment barriers.`
      : priority === "Moderate"
        ? `Assign targeted practice set for ${weakestSubject?.name ?? "key modules"} and schedule a supportive check-in within 2 weeks.`
        : "Maintain current study cadence; consider inviting to optional peer-mentor circle.";

  const summaryReason = buildSummaryReason(priority, reasons, student, rules);

  return {
    ...student,
    priority,
    riskScore,
    decliningTrend: trendFlagged,
    trendDelta: delta,
    reasons,
    summaryReason,
    suggestedAction,
  };
}

export function classifyAllStudents(
  students: StudentRecord[],
  rules: RuleConfig,
): ClassifiedStudent[] {
  return students.map((s) => classifyStudent(s, rules));
}

export function getPriorityLabel(priority: SupportPriority): string {
  return `${priority} Support Priority`;
}

export function computeCohortAnalytics(classified: ClassifiedStudent[]) {
  const total = classified.length;
  const high = classified.filter((s) => s.priority === "High").length;
  const moderate = classified.filter((s) => s.priority === "Moderate").length;
  const low = classified.filter((s) => s.priority === "Low").length;
  const declining = classified.filter((s) => s.decliningTrend).length;

  const avgAttendance = total
    ? Math.round(
        classified.reduce((acc, s) => acc + s.attendance, 0) / total,
      )
    : 0;
  const avgMarks = total
    ? Math.round(classified.reduce((acc, s) => acc + s.examMarks, 0) / total)
    : 0;
  const avgAssignments = total
    ? Math.round(
        classified.reduce((acc, s) => acc + s.assignmentCompletion, 0) / total,
      )
    : 0;

  // Attendance distribution buckets
  const attendanceBuckets = [
    { range: "< 55%", count: 0 },
    { range: "55–64%", count: 0 },
    { range: "65–74%", count: 0 },
    { range: "75–84%", count: 0 },
    { range: "85–100%", count: 0 },
  ];
  // Marks distribution buckets
  const marksBuckets = [
    { range: "< 45%", count: 0 },
    { range: "45–59%", count: 0 },
    { range: "60–74%", count: 0 },
    { range: "75–84%", count: 0 },
    { range: "85–100%", count: 0 },
  ];
  // Assignment completion buckets
  const assignmentBuckets = [
    { range: "< 50%", count: 0 },
    { range: "50–64%", count: 0 },
    { range: "65–74%", count: 0 },
    { range: "75–89%", count: 0 },
    { range: "90–100%", count: 0 },
  ];

  const subjectMap: Record<
    string,
    {
      code: string;
      name: string;
      count: number;
      att: number;
      marks: number;
      assign: number;
      high: number;
      moderate: number;
      low: number;
    }
  > = {};

  const cohortMap: Record<
    string,
    {
      cohort: string;
      count: number;
      att: number;
      marks: number;
      assign: number;
      high: number;
      moderate: number;
      low: number;
    }
  > = {};

  for (const s of classified) {
    if (s.attendance < 55) attendanceBuckets[0].count++;
    else if (s.attendance < 65) attendanceBuckets[1].count++;
    else if (s.attendance < 75) attendanceBuckets[2].count++;
    else if (s.attendance < 85) attendanceBuckets[3].count++;
    else attendanceBuckets[4].count++;

    if (s.examMarks < 45) marksBuckets[0].count++;
    else if (s.examMarks < 60) marksBuckets[1].count++;
    else if (s.examMarks < 75) marksBuckets[2].count++;
    else if (s.examMarks < 85) marksBuckets[3].count++;
    else marksBuckets[4].count++;

    if (s.assignmentCompletion < 50) assignmentBuckets[0].count++;
    else if (s.assignmentCompletion < 65) assignmentBuckets[1].count++;
    else if (s.assignmentCompletion < 75) assignmentBuckets[2].count++;
    else if (s.assignmentCompletion < 90) assignmentBuckets[3].count++;
    else assignmentBuckets[4].count++;

    if (!cohortMap[s.cohort]) {
      cohortMap[s.cohort] = {
        cohort: s.cohort,
        count: 0,
        att: 0,
        marks: 0,
        assign: 0,
        high: 0,
        moderate: 0,
        low: 0,
      };
    }
    const cEntry = cohortMap[s.cohort];
    cEntry.count++;
    cEntry.att += s.attendance;
    cEntry.marks += s.examMarks;
    cEntry.assign += s.assignmentCompletion;
    if (s.priority === "High") cEntry.high++;
    else if (s.priority === "Moderate") cEntry.moderate++;
    else cEntry.low++;

    for (const subj of s.subjects || []) {
      const key = subj.name || subj.code;
      if (!subjectMap[key]) {
        subjectMap[key] = {
          code: subj.code,
          name: subj.name,
          count: 0,
          att: 0,
          marks: 0,
          assign: 0,
          high: 0,
          moderate: 0,
          low: 0,
        };
      }
      const entry = subjectMap[key];
      entry.count++;
      entry.att += subj.attendance;
      entry.marks += subj.marks;
      entry.assign += subj.assignments;
      if (subj.marks < 45 || subj.attendance < 65) entry.high++;
      else if (subj.marks < 60 || subj.attendance < 75) entry.moderate++;
      else entry.low++;
    }
  }

  const subjects = Object.values(subjectMap)
    .map((v) => ({
      code: v.code,
      name: v.name,
      studentCount: v.count,
      avgAttendance: Math.round(v.att / Math.max(1, v.count)),
      avgMarks: Math.round(v.marks / Math.max(1, v.count)),
      avgAssignments: Math.round(v.assign / Math.max(1, v.count)),
      highCount: v.high,
      moderateCount: v.moderate,
      lowCount: v.low,
    }))
    .sort((a, b) => a.avgMarks - b.avgMarks);

  const cohorts = Object.values(cohortMap)
    .map((v) => ({
      cohort: v.cohort,
      studentCount: v.count,
      avgAttendance: Math.round(v.att / Math.max(1, v.count)),
      avgMarks: Math.round(v.marks / Math.max(1, v.count)),
      avgAssignments: Math.round(v.assign / Math.max(1, v.count)),
      high: v.high,
      moderate: v.moderate,
      low: v.low,
    }))
    .sort((a, b) => a.cohort.localeCompare(b.cohort));

  const scatterData = classified.map((s) => ({
    id: s.id,
    attendance: s.attendance,
    examMarks: s.examMarks,
    assignmentCompletion: s.assignmentCompletion,
    priority: s.priority,
    riskScore: s.riskScore,
    cohort: s.cohort,
  }));

  const priorityDistribution = [
    { name: "High Support", priority: "High" as const, value: high, color: "#E5252A" },
    {
      name: "Moderate Support",
      priority: "Moderate" as const,
      value: moderate,
      color: "#F59E0B",
    },
    { name: "Low Support", priority: "Low" as const, value: low, color: "#10B981" },
  ];

  // Aggregated 3-test average trend
  const testTrend = [0, 1, 2].map((idx) => ({
    assessment: `Assessment ${idx + 1}`,
    avgScore: total
      ? Math.round(
          classified.reduce((acc, s) => acc + (s.recentTests?.[idx] ?? s.examMarks), 0) /
            total,
        )
      : 0,
    highGroupAvg: high
      ? Math.round(
          classified
            .filter((s) => s.priority === "High")
            .reduce((acc, s) => acc + (s.recentTests?.[idx] ?? s.examMarks), 0) / high,
        )
      : 0,
    lowGroupAvg: low
      ? Math.round(
          classified
            .filter((s) => s.priority === "Low")
            .reduce((acc, s) => acc + (s.recentTests?.[idx] ?? s.examMarks), 0) / low,
        )
      : 0,
  }));

  return {
    total,
    high,
    moderate,
    low,
    declining,
    requiringSupport: high + moderate,
    avgAttendance,
    avgMarks,
    avgAssignments,
    attendanceBuckets,
    marksBuckets,
    assignmentBuckets,
    subjects,
    cohorts,
    scatterData,
    priorityDistribution,
    testTrend,
  };
}
