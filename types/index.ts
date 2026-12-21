export type UserRole = "student" | "faculty" | "admin";
export type AccountStatus = "active" | "inactive";
export type SupportPriority = "High" | "Moderate" | "Low";
export type MentoringStatus = "Pending" | "In Progress" | "Resolved";
export type NotificationCategory =
  | "performance"
  | "attendance"
  | "assignment"
  | "mentoring"
  | "system";

export interface SessionUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  studentId?: string;
  facultyId?: string;
  cohort?: string;
  department?: string;
  assignedSubjects?: string[];
  mode: "firebase" | "local" | "demo";
  iat: number;
  exp: number;
}

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  studentId?: string;
  facultyId?: string;
  cohort?: string;
  department?: string;
  assignedSubjects?: string[];
  passwordHash?: string; // scrypt hash for local/demo accounts (never sent to client)
  createdAt: string;
  lastLoginAt?: string;
}

export type PublicUserAccount = Omit<UserAccount, "passwordHash">;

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

export interface MentoringRecord {
  id: string;
  studentId: string;
  facultyUid: string;
  facultyName: string;
  date: string;
  concern: string;
  suggestedAction: string;
  status: MentoringStatus;
  createdAt: string;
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
  updatedAt?: string;
  updatedBy?: string;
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
  summaryReason: string; // Friendly single-sentence explanation
  suggestedAction: string;
}

export interface DatasetEntry {
  id: string;
  filename: string;
  uploadedBy: string;
  uploaderName: string;
  rowCount: number;
  validCount: number;
  errorCount: number;
  status: "processed" | "partial" | "failed";
  uploadedAt: string;
}

export interface AppNotification {
  id: string;
  userId?: string;
  studentId?: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  details: string;
  target?: string;
  createdAt: string;
}

export interface CsvPreviewRow {
  rowNumber: number;
  raw: Record<string, string>;
  valid: boolean;
  errors: string[];
  parsed?: StudentRecord;
}

export interface StoreSchema {
  users: UserAccount[];
  students: StudentRecord[];
  mentoringRecords: MentoringRecord[];
  datasets: DatasetEntry[];
  notifications: AppNotification[];
  activityLogs: ActivityLog[];
  rules: RuleConfig;
}
