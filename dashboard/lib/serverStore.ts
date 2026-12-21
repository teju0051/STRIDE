import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  ActivityLog,
  AppNotification,
  DatasetEntry,
  MentoringRecord,
  PublicUserAccount,
  RuleConfig,
  StoreSchema,
  StudentRecord,
  UserAccount,
} from "@/types";
import { DEFAULT_RULES } from "@/lib/ruleEngine";

const STORE_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(STORE_DIR, "store.json");

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function toPublicUser(user: UserAccount): PublicUserAccount {
  const { passwordHash: _omit, ...rest } = user;
  void _omit;
  return rest;
}

function makeSubjects(
  att: number,
  marks: number,
  assign: number,
  offsets: [number, number, number, number] = [-4, 2, -6, 6],
) {
  const clamp = (n: number) => Math.max(15, Math.min(100, Math.round(n)));
  return [
    {
      code: "CS-201",
      name: "Data Structures",
      attendance: clamp(att + offsets[0]),
      marks: clamp(marks + offsets[0]),
      assignments: clamp(assign + offsets[0]),
    },
    {
      code: "CS-202",
      name: "Database Systems",
      attendance: clamp(att + offsets[1]),
      marks: clamp(marks + offsets[1]),
      assignments: clamp(assign + offsets[1]),
    },
    {
      code: "MA-205",
      name: "Math & Algorithms",
      attendance: clamp(att + offsets[2]),
      marks: clamp(marks + offsets[2]),
      assignments: clamp(assign + offsets[2]),
    },
    {
      code: "OS-204",
      name: "Operating Systems",
      attendance: clamp(att + offsets[3]),
      marks: clamp(marks + offsets[3]),
      assignments: clamp(assign + offsets[3]),
    },
  ];
}

function buildSeedStore(): StoreSchema {
  const demoPass = hashPassword("Stride@2026");

  const users: UserAccount[] = [
    {
      uid: "usr-admin-1",
      name: "Dr. Meera Nair",
      email: "demo.admin@stride.edu",
      role: "admin",
      status: "active",
      department: "Institutional Analytics & QA",
      passwordHash: demoPass,
      createdAt: "2026-08-10T09:00:00.000Z",
      lastLoginAt: "2026-12-20T08:15:00.000Z",
    },
    {
      uid: "usr-fac-1",
      name: "Prof. Aarav Mehta",
      email: "demo.faculty@stride.edu",
      role: "faculty",
      status: "active",
      facultyId: "FAC-101",
      department: "Computer Science",
      assignedSubjects: ["Data Structures", "Math & Algorithms"],
      passwordHash: demoPass,
      createdAt: "2026-08-14T10:30:00.000Z",
      lastLoginAt: "2026-12-20T11:42:00.000Z",
    },
    {
      uid: "usr-fac-2",
      name: "Dr. Ananya Rao",
      email: "ananya.rao@stride.edu",
      role: "faculty",
      status: "active",
      facultyId: "FAC-102",
      department: "Data Science",
      assignedSubjects: ["Database Systems", "Machine Learning"],
      passwordHash: demoPass,
      createdAt: "2026-08-18T12:00:00.000Z",
      lastLoginAt: "2026-12-19T15:10:00.000Z",
    },
    {
      uid: "usr-fac-3",
      name: "Prof. Rohan Kulkarni",
      email: "rohan.k@stride.edu",
      role: "faculty",
      status: "active",
      facultyId: "FAC-103",
      department: "Systems Engineering",
      assignedSubjects: ["Operating Systems", "Computer Networks"],
      passwordHash: demoPass,
      createdAt: "2026-09-01T09:15:00.000Z",
      lastLoginAt: "2026-12-18T16:20:00.000Z",
    },
    {
      uid: "usr-stu-104",
      name: "Riya Deshmukh (Demo)",
      email: "demo.student@stride.edu",
      role: "student",
      status: "active",
      studentId: "STU-104",
      cohort: "CS-101",
      department: "Computer Science",
      passwordHash: demoPass,
      createdAt: "2026-08-20T09:00:00.000Z",
      lastLoginAt: "2026-12-20T14:05:00.000Z",
    },
    {
      uid: "usr-stu-112",
      name: "Student STU-112",
      email: "stu112@stride.edu",
      role: "student",
      status: "active",
      studentId: "STU-112",
      cohort: "CS-101",
      department: "Computer Science",
      passwordHash: demoPass,
      createdAt: "2026-08-20T09:05:00.000Z",
    },
    {
      uid: "usr-stu-119",
      name: "Student STU-119",
      email: "stu119@stride.edu",
      role: "student",
      status: "active",
      studentId: "STU-119",
      cohort: "CS-102",
      department: "Computer Science",
      passwordHash: demoPass,
      createdAt: "2026-08-20T09:10:00.000Z",
    },
    {
      uid: "usr-stu-125",
      name: "Student STU-125",
      email: "stu125@stride.edu",
      role: "student",
      status: "active",
      studentId: "STU-125",
      cohort: "CS-102",
      department: "Computer Science",
      passwordHash: demoPass,
      createdAt: "2026-08-20T09:15:00.000Z",
    },
    {
      uid: "usr-stu-131",
      name: "Student STU-131",
      email: "stu131@stride.edu",
      role: "student",
      status: "active",
      studentId: "STU-131",
      cohort: "CS-103",
      department: "Computer Science",
      passwordHash: demoPass,
      createdAt: "2026-08-21T10:00:00.000Z",
    },
    {
      uid: "usr-stu-138",
      name: "Student STU-138",
      email: "stu138@stride.edu",
      role: "student",
      status: "inactive",
      studentId: "STU-138",
      cohort: "DS-201",
      department: "Data Science",
      passwordHash: demoPass,
      createdAt: "2026-08-22T11:20:00.000Z",
    },
  ];

  const students: StudentRecord[] = [
    {
      id: "STU-104",
      cohort: "CS-101",
      attendance: 68,
      examMarks: 54,
      assignmentCompletion: 62,
      recentTests: [72, 62, 54],
      subjects: makeSubjects(68, 54, 62, [-5, 4, -8, 8]),
      mentoringNotes: [
        {
          id: "N-104-1",
          date: "Dec 18, 2026",
          mentor: "Prof. Aarav Mehta",
          note: "Reviewed declining trend across the last 3 assessments; student noted scheduling overlap during lab hours.",
          actionItem: "Attend Math & Algorithms clinic twice weekly",
        },
      ],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Aarav Mehta",
    },
    {
      id: "STU-101",
      cohort: "CS-101",
      attendance: 54,
      examMarks: 41,
      assignmentCompletion: 46,
      recentTests: [68, 55, 41],
      subjects: makeSubjects(54, 41, 46, [-6, 3, -9, 5]),
      mentoringNotes: [
        {
          id: "N-101-1",
          date: "Dec 17, 2026",
          mentor: "Prof. Aarav Mehta",
          note: "Student missed 2 weeks due to medical leave; shared recorded lectures and extended lab deadline.",
          actionItem: "1-on-1 follow-up on Dec 24",
        },
      ],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Aarav Mehta",
    },
    {
      id: "STU-108",
      cohort: "CS-101",
      attendance: 59,
      examMarks: 39,
      assignmentCompletion: 44,
      recentTests: [58, 49, 39],
      subjects: makeSubjects(59, 39, 44, [-4, 2, -7, 6]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Aarav Mehta",
    },
    {
      id: "STU-112",
      cohort: "CS-101",
      attendance: 62,
      examMarks: 43,
      assignmentCompletion: 51,
      recentTests: [66, 54, 43],
      subjects: makeSubjects(62, 43, 51, [-3, 2, -5, 5]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Aarav Mehta",
    },
    {
      id: "STU-115",
      cohort: "CS-102",
      attendance: 48,
      examMarks: 36,
      assignmentCompletion: 38,
      recentTests: [52, 43, 36],
      subjects: makeSubjects(48, 36, 38, [-5, 4, -8, 7]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-119",
      cohort: "CS-102",
      attendance: 71,
      examMarks: 56,
      assignmentCompletion: 65,
      recentTests: [70, 63, 56],
      subjects: makeSubjects(71, 56, 65, [-3, 4, -6, 6]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-122",
      cohort: "CS-102",
      attendance: 74,
      examMarks: 63,
      assignmentCompletion: 72,
      recentTests: [64, 61, 63],
      subjects: makeSubjects(74, 63, 72, [-2, 3, -4, 4]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-125",
      cohort: "CS-102",
      attendance: 88,
      examMarks: 78,
      assignmentCompletion: 91,
      recentTests: [72, 75, 78],
      subjects: makeSubjects(88, 78, 91, [-2, 4, -3, 5]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-129",
      cohort: "CS-103",
      attendance: 66,
      examMarks: 58,
      assignmentCompletion: 70,
      recentTests: [61, 59, 58],
      subjects: makeSubjects(66, 58, 70, [-3, 2, -6, 7]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Rohan Kulkarni",
    },
    {
      id: "STU-131",
      cohort: "CS-103",
      attendance: 72,
      examMarks: 52,
      assignmentCompletion: 68,
      recentTests: [69, 60, 52],
      subjects: makeSubjects(72, 52, 68, [-4, 5, -7, 6]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Rohan Kulkarni",
    },
    {
      id: "STU-134",
      cohort: "CS-103",
      attendance: 92,
      examMarks: 86,
      assignmentCompletion: 95,
      recentTests: [81, 84, 86],
      subjects: makeSubjects(92, 86, 95, [-1, 3, -2, 4]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Rohan Kulkarni",
    },
    {
      id: "STU-138",
      cohort: "DS-201",
      attendance: 91,
      examMarks: 82,
      assignmentCompletion: 94,
      recentTests: [78, 80, 82],
      subjects: makeSubjects(91, 82, 94, [-2, 4, -3, 3]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-142",
      cohort: "DS-201",
      attendance: 84,
      examMarks: 74,
      assignmentCompletion: 86,
      recentTests: [71, 73, 74],
      subjects: makeSubjects(84, 74, 86, [-3, 3, -4, 4]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-145",
      cohort: "DS-201",
      attendance: 79,
      examMarks: 71,
      assignmentCompletion: 80,
      recentTests: [68, 70, 71],
      subjects: makeSubjects(79, 71, 80, [-2, 4, -5, 3]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-149",
      cohort: "DS-201",
      attendance: 61,
      examMarks: 47,
      assignmentCompletion: 53,
      recentTests: [64, 55, 47],
      subjects: makeSubjects(61, 47, 53, [-4, 2, -6, 5]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
    {
      id: "STU-153",
      cohort: "CS-103",
      attendance: 95,
      examMarks: 91,
      assignmentCompletion: 98,
      recentTests: [88, 90, 91],
      subjects: makeSubjects(95, 91, 98, [-1, 2, -2, 3]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Rohan Kulkarni",
    },
    {
      id: "STU-157",
      cohort: "CS-101",
      attendance: 77,
      examMarks: 66,
      assignmentCompletion: 79,
      recentTests: [65, 65, 66],
      subjects: makeSubjects(77, 66, 79, [-2, 3, -4, 4]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Prof. Aarav Mehta",
    },
    {
      id: "STU-160",
      cohort: "CS-102",
      attendance: 83,
      examMarks: 77,
      assignmentCompletion: 88,
      recentTests: [73, 75, 77],
      subjects: makeSubjects(83, 77, 88, [-2, 2, -3, 4]),
      mentoringNotes: [],
      updatedAt: "2026-12-19T14:20:00.000Z",
      updatedBy: "Dr. Ananya Rao",
    },
  ];

  const mentoringRecords: MentoringRecord[] = [
    {
      id: "MNT-101",
      studentId: "STU-104",
      facultyUid: "usr-fac-1",
      facultyName: "Prof. Aarav Mehta",
      date: "2026-12-18",
      concern:
        "Gradual drop across 3 assessments and missed lab sessions in Math & Algorithms.",
      suggestedAction:
        "Join Tuesday/Thursday peer study clinic and submit backlog Lab 4–5.",
      status: "In Progress",
      createdAt: "2026-12-18T11:30:00.000Z",
    },
    {
      id: "MNT-102",
      studentId: "STU-101",
      facultyUid: "usr-fac-1",
      facultyName: "Prof. Aarav Mehta",
      date: "2026-12-17",
      concern:
        "Medical absence caused 2-week gap in Data Structures and low midterm score (41%).",
      suggestedAction:
        "Provide lecture recordings and schedule catch-up diagnostic quiz.",
      status: "Pending",
      createdAt: "2026-12-17T14:15:00.000Z",
    },
    {
      id: "MNT-103",
      studentId: "STU-115",
      facultyUid: "usr-fac-2",
      facultyName: "Dr. Ananya Rao",
      date: "2026-12-15",
      concern:
        "Attendance fell below 50% with multiple incomplete assignments.",
      suggestedAction:
        "Coordinate academic advisor check-in and weekly milestone tracking.",
      status: "Pending",
      createdAt: "2026-12-15T10:00:00.000Z",
    },
    {
      id: "MNT-104",
      studentId: "STU-119",
      facultyUid: "usr-fac-2",
      facultyName: "Dr. Ananya Rao",
      date: "2026-12-10",
      concern: "Slightly declining quiz trend in Database Systems.",
      suggestedAction: "Completed normalization workshop; scores stabilized.",
      status: "Resolved",
      createdAt: "2026-12-10T16:40:00.000Z",
    },
  ];

  const datasets: DatasetEntry[] = [
    {
      id: "DS-001",
      filename: "fall_2026_cs_cohort_midterm.csv",
      uploadedBy: "usr-fac-1",
      uploaderName: "Prof. Aarav Mehta",
      rowCount: 12,
      validCount: 12,
      errorCount: 0,
      status: "processed",
      uploadedAt: "2026-12-16T09:20:00.000Z",
    },
    {
      id: "DS-002",
      filename: "ds201_batch_assessment_3.csv",
      uploadedBy: "usr-fac-2",
      uploaderName: "Dr. Ananya Rao",
      rowCount: 7,
      validCount: 6,
      errorCount: 1,
      status: "partial",
      uploadedAt: "2026-12-19T14:20:00.000Z",
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: "NOTIF-1",
      userId: "usr-stu-104",
      studentId: "STU-104",
      title: "Faculty Mentoring Note Added",
      message:
        "Prof. Aarav Mehta recommended attending the Math & Algorithms clinic twice weekly.",
      category: "mentoring",
      read: false,
      createdAt: "2026-12-18T11:35:00.000Z",
    },
    {
      id: "NOTIF-2",
      userId: "usr-stu-104",
      studentId: "STU-104",
      title: "Attendance Below Recommended Level",
      message:
        "Your overall attendance is 68%, below the recommended 75% benchmark. Let's work together to lift it.",
      category: "attendance",
      read: false,
      createdAt: "2026-12-17T08:00:00.000Z",
    },
    {
      id: "NOTIF-3",
      userId: "usr-stu-104",
      studentId: "STU-104",
      title: "Assignment Reminder: Lab 5 Due Soon",
      message:
        "You have pending practice submissions in Data Structures and Math & Algorithms.",
      category: "assignment",
      read: false,
      createdAt: "2026-12-16T15:00:00.000Z",
    },
    {
      id: "NOTIF-4",
      userId: "usr-stu-104",
      studentId: "STU-104",
      title: "Support Status Updated",
      message:
        "Your academic support priority is currently Moderate. Open My Support Status for clear explanations and tips.",
      category: "performance",
      read: true,
      createdAt: "2026-12-14T12:00:00.000Z",
    },
  ];

  const activityLogs: ActivityLog[] = [
    {
      id: "ACT-1",
      actorUid: "usr-fac-2",
      actorName: "Dr. Ananya Rao",
      actorRole: "faculty",
      action: "DATASET_UPLOADED",
      details:
        "Uploaded ds201_batch_assessment_3.csv (6 valid, 1 error skipped).",
      target: "DS-002",
      createdAt: "2026-12-19T14:20:00.000Z",
    },
    {
      id: "ACT-2",
      actorUid: "usr-fac-1",
      actorName: "Prof. Aarav Mehta",
      actorRole: "faculty",
      action: "MENTORING_LOGGED",
      details: "Logged mentoring check-in for STU-104 (In Progress).",
      target: "STU-104",
      createdAt: "2026-12-18T11:30:00.000Z",
    },
    {
      id: "ACT-3",
      actorUid: "usr-admin-1",
      actorName: "Dr. Meera Nair",
      actorRole: "admin",
      action: "RULES_UPDATED",
      details: "Published Rule Engine v2.4 thresholds for Fall 2026.",
      target: "v2.4",
      createdAt: "2026-12-18T10:00:00.000Z",
    },
    {
      id: "ACT-4",
      actorUid: "usr-fac-1",
      actorName: "Prof. Aarav Mehta",
      actorRole: "faculty",
      action: "DATASET_UPLOADED",
      details: "Uploaded fall_2026_cs_cohort_midterm.csv (12 valid records).",
      target: "DS-001",
      createdAt: "2026-12-16T09:20:00.000Z",
    },
    {
      id: "ACT-5",
      actorUid: "usr-admin-1",
      actorName: "Dr. Meera Nair",
      actorRole: "admin",
      action: "FACULTY_CREATED",
      details: "Created faculty account for Prof. Rohan Kulkarni (FAC-103).",
      target: "rohan.k@stride.edu",
      createdAt: "2026-09-01T09:15:00.000Z",
    },
  ];

  return {
    users,
    students,
    mentoringRecords,
    datasets,
    notifications,
    activityLogs,
    rules: DEFAULT_RULES,
  };
}

let memoryStore: StoreSchema | null = null;

function ensureStoreLoaded(): StoreSchema {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      memoryStore = JSON.parse(raw) as StoreSchema;
      return memoryStore;
    }
  } catch {
    // Re-seed if corrupt or unreadable
  }
  const seed = buildSeedStore();
  memoryStore = seed;
  persistStore(seed);
  return seed;
}

function persistStore(store: StoreSchema) {
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // Ignore read-only FS environments (e.g., serverless)  memoryStore still works
  }
}

export function readStore(): StoreSchema {
  return ensureStoreLoaded();
}

export function mutateStore<T>(mutator: (store: StoreSchema) => T): T {
  const store = ensureStoreLoaded();
  const result = mutator(store);
  persistStore(store);
  return result;
}

export function logActivity(
  store: StoreSchema,
  entry: Omit<ActivityLog, "id" | "createdAt">,
) {
  const log: ActivityLog = {
    id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  store.activityLogs.unshift(log);
  if (store.activityLogs.length > 250) {
    store.activityLogs = store.activityLogs.slice(0, 250);
  }
  return log;
}

export function getRules(): RuleConfig {
  return readStore().rules;
}
