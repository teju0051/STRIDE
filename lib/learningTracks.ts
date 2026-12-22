export interface LearningTrack {
  id: string;
  title: string;
  category: string;
  url: string;
  description: string;
  modules: string[];
  minAttendance: number;
  enabled: boolean;
}

export interface StudentTrackProgress {
  lastTrackId: string | null;
  lastOpenedAt: string | null;
  tracks: Record<
    string,
    {
      lastModuleIndex: number;
      completedModules: number[];
      lastOpenedAt: string | null;
    }
  >;
}

export type EligibilityOverrideMap = Record<string, "grant" | "revoke">;

export const STORAGE_KEYS = {
  TRACKS: "stride_learning_tracks_v1",
  OVERRIDES: "stride_track_eligibility_overrides_v1",
  progress: (studentKey: string) =>
    `stride_track_progress_${studentKey.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_v1`,
  lastLogin: (studentKey: string) =>
    `stride_student_last_login_${studentKey.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_v1`,
};

export const DEFAULT_LEARNING_TRACKS: LearningTrack[] = [
  {
    id: "python",
    title: "Python Programming",
    category: "Programming",
    url: "https://www.w3schools.com/python/default.asp",
    description:
      "Learn Python syntax, data structures, functions, OOP, and file handling with interactive examples.",
    modules: [
      "Python Intro & Getting Started",
      "Syntax, Variables & Data Types",
      "Conditions & Loops",
      "Lists, Tuples, Sets & Dicts",
      "Functions & Lambda",
      "Classes & OOP Basics",
      "Modules & Error Handling",
      "File Handling & Practice",
    ],
    minAttendance: 0,
    enabled: true,
  },
  {
    id: "java",
    title: "Java Programming",
    category: "Programming",
    url: "https://www.w3schools.com/java/default.asp",
    description:
      "Master Java fundamentals including classes, inheritance, collections, and exception handling.",
    modules: [
      "Java Intro & Setup",
      "Variables, Types & Operators",
      "Control Statements & Loops",
      "Arrays & Strings",
      "Methods & Overloading",
      "OOP: Classes & Inheritance",
      "Collections & ArrayList",
      "Exception Handling & Files",
    ],
    minAttendance: 0,
    enabled: true,
  },
  {
    id: "cpp",
    title: "C++ Programming",
    category: "Programming",
    url: "https://www.w3schools.com/cpp/default.asp",
    description:
      "Build strong systems programming skills with C++ syntax, pointers, OOP, and STL containers.",
    modules: [
      "C++ Intro & Syntax",
      "Variables, Input & Output",
      "Conditions, Loops & Arrays",
      "Functions & References",
      "Pointers & Memory Basics",
      "Classes, Objects & Constructors",
      "Inheritance & Polymorphism",
      "Vectors, Maps & STL Basics",
    ],
    minAttendance: 0,
    enabled: true,
  },
  {
    id: "aws",
    title: "AWS Cloud Essentials",
    category: "Cloud Computing",
    url: "https://www.w3schools.com/aws/index.php",
    description:
      "Understand core AWS cloud services including IAM, EC2, S3, databases, serverless, and pricing.",
    modules: [
      "Cloud Computing Overview",
      "AWS Global Infrastructure",
      "IAM Security & Access",
      "EC2 Compute Instances",
      "S3 Storage & Buckets",
      "VPC & Networking Basics",
      "RDS & DynamoDB Databases",
      "AWS Lambda & Pricing",
    ],
    minAttendance: 0,
    enabled: true,
  },
];

export function loadLearningTracks(): LearningTrack[] {
  if (typeof window === "undefined") return DEFAULT_LEARNING_TRACKS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.TRACKS);
    if (!raw) return DEFAULT_LEARNING_TRACKS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as LearningTrack[];
    }
  } catch {
    // Ignore malformed storage
  }
  return DEFAULT_LEARNING_TRACKS;
}

export function saveLearningTracks(tracks: LearningTrack[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(tracks));
  } catch {
    // Ignore quota issues
  }
}

export function loadEligibilityOverrides(): EligibilityOverrideMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.OVERRIDES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed as EligibilityOverrideMap;
    }
  } catch {
    // Ignore malformed storage
  }
  return {};
}

export function saveEligibilityOverrides(overrides: EligibilityOverrideMap) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.OVERRIDES,
      JSON.stringify(overrides),
    );
  } catch {
    // Ignore quota issues
  }
}

export function loadStudentProgress(studentKey: string): StudentTrackProgress {
  const empty: StudentTrackProgress = {
    lastTrackId: null,
    lastOpenedAt: null,
    tracks: {},
  };
  if (typeof window === "undefined" || !studentKey) return empty;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.progress(studentKey));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<StudentTrackProgress>;
    return {
      lastTrackId: parsed.lastTrackId ?? null,
      lastOpenedAt: parsed.lastOpenedAt ?? null,
      tracks: parsed.tracks && typeof parsed.tracks === "object" ? parsed.tracks : {},
    };
  } catch {
    return empty;
  }
}

export function saveStudentProgress(
  studentKey: string,
  progress: StudentTrackProgress,
) {
  if (typeof window === "undefined" || !studentKey) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.progress(studentKey),
      JSON.stringify(progress),
    );
  } catch {
    // Ignore quota issues
  }
}

export function recordAndGetLastLogin(
  studentKey: string,
  authLastSignIn?: string | null,
): string | null {
  if (typeof window === "undefined" || !studentKey) {
    return authLastSignIn || null;
  }
  const key = STORAGE_KEYS.lastLogin(studentKey);
  try {
    const stored = window.localStorage.getItem(key);
    const nowIso = new Date().toISOString();
    window.localStorage.setItem(key, nowIso);
    return stored || authLastSignIn || nowIso;
  } catch {
    return authLastSignIn || null;
  }
}

export function checkTrackEligibility(params: {
  studentId: string;
  studentEmail?: string | null;
  attendance: number;
  track: LearningTrack;
  overrides: EligibilityOverrideMap;
}): { eligible: boolean; reason: string; override?: "grant" | "revoke" } {
  const { studentId, studentEmail, attendance, track, overrides } = params;
  const idKey = studentId.trim().toUpperCase();
  const emailKey = (studentEmail || "").trim().toLowerCase();
  const override =
    overrides[idKey] || (emailKey ? overrides[emailKey] : undefined);

  if (override === "grant") {
    return {
      eligible: true,
      reason: "Access granted by faculty",
      override: "grant",
    };
  }
  if (override === "revoke") {
    return {
      eligible: false,
      reason: "Access paused by faculty — contact your mentor",
      override: "revoke",
    };
  }
  if (attendance < track.minAttendance) {
    return {
      eligible: false,
      reason: `Requires ${track.minAttendance}% attendance (yours: ${attendance}%)`,
    };
  }
  return {
    eligible: true,
    reason:
      track.minAttendance > 0
        ? `Eligible (${attendance}% ≥ ${track.minAttendance}%)`
        : "Eligible — open to all active students",
  };
}

export function formatTimestamp(iso?: string | null): string {
  if (!iso) return "First visit";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recently";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
