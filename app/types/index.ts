export type SupportPriority = "High" | "Moderate" | "Low";

export interface SubjectScore {
  code: string;
  name: string;
  attendance: number;
  marks: number;
  assignments: number;
}

export interface MentoringNote {
  id: string;
  date: string;
  mentor: string;
  note: string;
  actionItem: string;
}

export interface StudentRecord {
  id: string; // Anonymized ID e.g. STU-104
  cohort: string;
  attendance: number;
  examMarks: number;
  assignmentCompletion: number;
  recentTests: [number, number, number]; // Last 3 assessments
  subjects: SubjectScore[];
  mentoringNotes: MentoringNote[];
}

export interface RuleConfig {
  highAttendanceCutoff: number; // Flag High if attendance < this (default 65)
  highMarksCutoff: number; // Flag High if marks < this (default 45)
  highAssignmentCutoff: number; // Flag High if assignments < this (default 50)
  moderateAttendanceCutoff: number; // Moderate band lower bound (default 75)
  moderateMarksCutoff: number; // Moderate band lower bound (default 60)
  moderateAssignmentCutoff: number; // Moderate band lower bound (default 75)
  flagDecliningTrend: boolean; // Detect continuous 3-test drop
  declineDropThreshold: number; // Minimum total drop % to flag (default 15)
  version: string;
  updatedAt: string;
  updatedBy: string;
}

export interface ClassifiedStudent extends StudentRecord {
  priority: SupportPriority;
  riskScore: number; // 0-100
  decliningTrend: boolean;
  trendDelta: number; // e.g., -27
  reasons: string[];
  suggestedAction: string;
}
