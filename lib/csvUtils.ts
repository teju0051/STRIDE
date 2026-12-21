import Papa from "papaparse";
import { CsvPreviewRow, StudentRecord, SubjectScore } from "@/types";

const COLUMN_ALIASES: Record<string, string[]> = {
  id: [
    "student_id",
    "studentid",
    "id",
    "anonymized_id",
    "anonymized_identifier",
    "roll_no",
    "student id",
  ],
  cohort: ["cohort", "section", "group", "batch", "class"],
  attendance: [
    "attendance",
    "attendance_%",
    "attendance_percentage",
    "attendance percentage",
    "att",
  ],
  examMarks: [
    "exam_marks",
    "exammarks",
    "examination_marks",
    "examination marks",
    "marks",
    "score",
    "marks_%",
  ],
  assignmentCompletion: [
    "assignment_completion",
    "assignmentcompletion",
    "assignments",
    "assignment_%",
    "assignment completion",
    "assignment_completion_percentage",
  ],
  subject: ["subject", "course", "subject_name"],
  test1: ["test1", "test_1", "prev_marks", "assessment_1"],
  test2: ["test2", "test_2", "assessment_2"],
  test3: ["test3", "test_3", "assessment_3"],
};

function findValue(
  row: Record<string, string>,
  aliases: string[],
): string | undefined {
  const entries = Object.entries(row);
  for (const [k, v] of entries) {
    const norm = k.trim().toLowerCase();
    if (aliases.includes(norm)) {
      return v?.toString().trim();
    }
  }
  return undefined;
}

function parsePercentage(raw: string | undefined): number | null {
  if (raw === undefined || raw === "") return null;
  const cleaned = raw.replace("%", "").trim();
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return n;
}

export function parseAndValidateStudentCsv(csvText: string): {
  headers: string[];
  rows: CsvPreviewRow[];
  structuralError: string | null;
} {
  const result = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: "greedy",
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    return {
      headers: [],
      rows: [],
      structuralError: result.errors[0].message || "Failed to parse CSV file.",
    };
  }

  const headers = (result.meta.fields || []).map((h) => h.trim());
  const normalized = headers.map((h) => h.toLowerCase());

  const hasId = COLUMN_ALIASES.id.some((a) => normalized.includes(a));
  const hasAtt = COLUMN_ALIASES.attendance.some((a) => normalized.includes(a));
  const hasMarks = COLUMN_ALIASES.examMarks.some((a) => normalized.includes(a));
  const hasAssign = COLUMN_ALIASES.assignmentCompletion.some((a) =>
    normalized.includes(a),
  );

  const missing: string[] = [];
  if (!hasId) missing.push("student_id");
  if (!hasAtt) missing.push("attendance");
  if (!hasMarks) missing.push("exam_marks");
  if (!hasAssign) missing.push("assignment_completion");

  if (missing.length > 0) {
    return {
      headers,
      rows: [],
      structuralError: `Missing required CSV columns: ${missing.join(", ")}. Expected columns: student_id, attendance, exam_marks, assignment_completion (optional: cohort, subject, test1, test2, test3).`,
    };
  }

  const seenIds = new Set<string>();
  const rows: CsvPreviewRow[] = result.data.map((raw, idx) => {
    const errors: string[] = [];
    const id = (findValue(raw, COLUMN_ALIASES.id) || "").toUpperCase();
    const cohort = findValue(raw, COLUMN_ALIASES.cohort) || "CS-101";
    const subjectName = findValue(raw, COLUMN_ALIASES.subject) || "";

    const att = parsePercentage(findValue(raw, COLUMN_ALIASES.attendance));
    const marks = parsePercentage(findValue(raw, COLUMN_ALIASES.examMarks));
    const assign = parsePercentage(
      findValue(raw, COLUMN_ALIASES.assignmentCompletion),
    );
    const t1 = parsePercentage(findValue(raw, COLUMN_ALIASES.test1));
    const t2 = parsePercentage(findValue(raw, COLUMN_ALIASES.test2));
    const t3 = parsePercentage(findValue(raw, COLUMN_ALIASES.test3));

    if (!id) {
      errors.push("Student ID is required");
    } else if (!/^[A-Z0-9_-]{3,20}$/.test(id)) {
      errors.push("Student ID must be 3–20 alphanumeric chars (- or _ allowed)");
    } else if (seenIds.has(id)) {
      errors.push(`Duplicate Student ID "${id}" in file`);
    } else {
      seenIds.add(id);
    }

    if (att === null || att < 0 || att > 100) {
      errors.push("Attendance must be a number between 0 and 100");
    }
    if (marks === null || marks < 0 || marks > 100) {
      errors.push("Exam marks must be a number between 0 and 100");
    }
    if (assign === null || assign < 0 || assign > 100) {
      errors.push("Assignment completion must be a number between 0 and 100");
    }

    const valid = errors.length === 0;
    let parsed: StudentRecord | undefined;

    if (valid && att !== null && marks !== null && assign !== null) {
      const attR = Math.round(att);
      const marksR = Math.round(marks);
      const assignR = Math.round(assign);
      const test1 = t1 !== null && t1 >= 0 && t1 <= 100 ? Math.round(t1) : marksR;
      const test2 = t2 !== null && t2 >= 0 && t2 <= 100 ? Math.round(t2) : marksR;
      const test3 = t3 !== null && t3 >= 0 && t3 <= 100 ? Math.round(t3) : marksR;

      const subjects: SubjectScore[] = subjectName
        ? [
            {
              code: subjectName
                .replace(/[^A-Za-z0-9]/g, "")
                .slice(0, 6)
                .toUpperCase() || "SUBJ-1",
              name: subjectName,
              attendance: attR,
              marks: marksR,
              assignments: assignR,
            },
          ]
        : [
            {
              code: "CS-201",
              name: "Data Structures",
              attendance: attR,
              marks: Math.max(0, Math.min(100, marksR - 2)),
              assignments: assignR,
            },
            {
              code: "CS-202",
              name: "Computer Systems",
              attendance: Math.max(0, Math.min(100, attR + 1)),
              marks: Math.max(0, Math.min(100, marksR + 2)),
              assignments: assignR,
            },
            {
              code: "MA-205",
              name: "Math & Algorithms",
              attendance: Math.max(0, Math.min(100, attR - 1)),
              marks: Math.max(0, Math.min(100, marksR - 3)),
              assignments: Math.max(0, Math.min(100, assignR - 2)),
            },
            {
              code: "CS-203",
              name: "Python Lab",
              attendance: Math.max(0, Math.min(100, attR + 2)),
              marks: Math.max(0, Math.min(100, marksR + 3)),
              assignments: Math.max(0, Math.min(100, assignR + 2)),
            },
          ];

      parsed = {
        id,
        cohort,
        attendance: attR,
        examMarks: marksR,
        assignmentCompletion: assignR,
        recentTests: [test1, test2, test3],
        subjects,
        mentoringNotes: [],
      };
    }

    return {
      rowNumber: idx + 2,
      raw,
      valid,
      errors,
      parsed,
    };
  });

  return { headers, rows, structuralError: null };
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
) {
  const escapeCell = (value: string | number | boolean | null | undefined) => {
    const s = value === null || value === undefined ? "" : String(value);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const SAMPLE_STUDENT_CSV = [
  "student_id,cohort,attendance,exam_marks,assignment_completion,subject,test1,test2,test3",
  "STU-201,CS-101,56,41,47,Data Structures,72,58,41",
  "STU-202,CS-102,71,58,69,Database Systems,69,63,58",
  "STU-203,CS-103,92,86,95,Operating Systems,81,84,86",
  "STU-204,DS-201,62,48,54,Machine Learning,68,57,48",
  "STU-205,DS-201,79,73,82,Math & Algorithms,70,72,73",
].join("\n");
