"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  getCurrentSessionUser,
  signOutUser,
  ROLE_ROUTES,
} from "@/lib/authService";
import { hideGlobalLoader } from "../components/GlobalLoader";
import StudentEligibilityModule from "../components/StudentEligibilityModule";
import {
  LayoutDashboard,
  CalendarCheck,
  Award,
  MessageSquareText,
  BookOpen,
  LogOut,
  Sun,
  Moon,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  UserCheck,
  GraduationCap,
  TrendingUp,
  ArrowUpRight,
  MapPin,
  FileCheck2,
  Calendar,
  Lightbulb,
  Target,
  Compass,
  Lock,
  PlayCircle,
  Check,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_LEARNING_TRACKS,
  loadLearningTracks,
  loadEligibilityOverrides,
  loadStudentProgress,
  saveStudentProgress,
  recordAndGetLastLogin,
  checkTrackEligibility,
  formatTimestamp,
  type LearningTrack,
  type EligibilityOverrideMap,
  type StudentTrackProgress,
} from "@/lib/learningTracks";

type StudentModuleKey =
  | "overview"
  | "courses"
  | "recommendations"
  | "eligibility"
  | "attendance"
  | "exams"
  | "notes"
  | "subjects";

interface ProfileRow {
  id: string;
  email: string;
  role: string;
  full_name: string | null;
  batch_name: string | null;
  student_code: string | null;
}

interface StudentRow {
  id: string;
  subject: string;
  batch_name: string;
  student_email: string | null;
  attendance: number;
  test1: number;
  test2: number;
  test3: number;
  assignments: number;
  status: string;
}

interface AttendanceLectureRow {
  id: string;
  student_id: string;
  subject: string;
  faculty_name: string;
  lecture_title: string;
  lecture_date: string;
  time_slot: string;
  room: string;
  status: "Present" | "Absent" | "Late";
}

interface ExamRow {
  id: string;
  student_id: string;
  subject: string;
  exam_name: string;
  marks: number;
  max_marks?: number;
  exam_date?: string;
}

interface SubjectRow {
  id: string;
  name: string;
  batch_name: string;
  faculty_name: string;
}

interface MentoringNoteRow {
  id: string;
  student_id: string;
  author: string;
  role?: string;
  subject?: string;
  note: string;
  created_at: string;
}

interface RuleConfig {
  highAttendanceBelow: number;
  highMarksBelow: number;
  highAssignmentsBelow: number;
  modAttendanceBelow: number;
  modMarksBelow: number;
  modAssignmentsBelow: number;
  dropAlertPoints: number;
}

const DEFAULT_RULES: RuleConfig = {
  highAttendanceBelow: 65,
  highMarksBelow: 50,
  highAssignmentsBelow: 60,
  modAttendanceBelow: 75,
  modMarksBelow: 65,
  modAssignmentsBelow: 75,
  dropAlertPoints: 10,
};

const NAV_ITEMS: {
  key: StudentModuleKey;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "overview", label: "Dashboard", icon: LayoutDashboard },
  { key: "courses", label: "Courses", icon: Compass },
  { key: "recommendations", label: "Recommendations", icon: Lightbulb },
  { key: "eligibility", label: "Eligibility & Careers", icon: ShieldCheck },
  { key: "attendance", label: "Attendance & Lectures", icon: CalendarCheck },
  { key: "exams", label: "Exam Results", icon: Award },
  { key: "notes", label: "Mentoring Notes", icon: MessageSquareText },
  { key: "subjects", label: "My Subjects", icon: BookOpen },
];

const MOBILE_NAV: {
  key: StudentModuleKey;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "overview", label: "Home", icon: LayoutDashboard },
  { key: "attendance", label: "Attendance", icon: CalendarCheck },
  { key: "exams", label: "Exams", icon: Award },
  { key: "notes", label: "Notes", icon: MessageSquareText },
  { key: "subjects", label: "Subjects", icon: BookOpen },
];

const SUBJECT_META: Record<
  string,
  {
    code: string;
    credits: number;
    faculty: string;
    room: string;
    topics: string[];
  }
> = {
  "data structures": {
    code: "IT-301",
    credits: 4,
    faculty: "Prof. Rajesh Kulkarni",
    room: "Lab 204",
    topics: [
      "Binary Search Trees & Traversals",
      "AVL Tree Rotations & Balancing",
      "Graph BFS & DFS Algorithms",
      "Hashing & Collision Resolution",
      "Priority Queues & Heaps",
    ],
  },
  dbms: {
    code: "IT-302",
    credits: 4,
    faculty: "Dr. Sneha Deshmukh",
    room: "Room 302",
    topics: [
      "ER Diagrams & Relational Schema",
      "Normalization (1NF, 2NF, 3NF & BCNF)",
      "SQL Joins, Views & Subqueries",
      "ACID Properties & Concurrency Control",
      "B+ Tree Indexing & Query Optimization",
    ],
  },
  "web engineering": {
    code: "IT-303",
    credits: 3,
    faculty: "Prof. Amit Verma",
    room: "Lab 105",
    topics: [
      "Modern React Component Architecture",
      "RESTful APIs & Authentication Flows",
      "Next.js App Router & Server Actions",
      "Responsive Design & Accessibility",
      "Web Security: CORS, XSS & CSRF",
    ],
  },
  "computer networks": {
    code: "IT-304",
    credits: 4,
    faculty: "Dr. Priya Nair",
    room: "Room 208",
    topics: [
      "OSI Model & TCP/IP Protocol Suite",
      "IPv4 Subnetting & CIDR Addressing",
      "Routing Protocols: RIP, OSPF & BGP",
      "TCP Congestion & Flow Control",
      "DNS, HTTP/3 & TLS Handshake",
    ],
  },
};

const FALLBACK_FACULTY_POOL = [
  "Dr. Priya Nair",
  "Prof. Rajesh Kulkarni",
  "Dr. Sneha Deshmukh",
  "Prof. Amit Verma",
  "Prof. Vikram Joshi",
];

function normalizeKey(value: string | null | undefined) {
  return (value || "").trim().toLowerCase();
}

function resolveFacultyName(
  rawFaculty: string | null | undefined,
  subjectName: string,
  index = 0,
) {
  const cleaned = (rawFaculty || "").trim();
  if (
    cleaned &&
    cleaned.toLowerCase() !== "assigned faculty" &&
    cleaned.toLowerCase() !== "tbd" &&
    cleaned.toLowerCase() !== "n/a"
  ) {
    return cleaned;
  }
  const meta = SUBJECT_META[normalizeKey(subjectName)];
  if (meta) return meta.faculty;
  return FALLBACK_FACULTY_POOL[index % FALLBACK_FACULTY_POOL.length];
}

function getSubjectMeta(subjectName: string, index = 0) {
  const meta = SUBJECT_META[normalizeKey(subjectName)];
  if (meta) return meta;
  return {
    code: `CS-${301 + index}`,
    credits: 3,
    faculty: FALLBACK_FACULTY_POOL[index % FALLBACK_FACULTY_POOL.length],
    room: `Room ${201 + index}`,
    topics: [
      `${subjectName}: Core Concepts`,
      `${subjectName}: Practical Workshop`,
      `${subjectName}: Case Study & Lab`,
      `${subjectName}: Architecture & Patterns`,
      `${subjectName}: Unit Revision`,
    ],
  };
}

function normalizeLectureStatus(raw: unknown): "Present" | "Absent" | "Late" {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (
    s === "present" ||
    s === "p" ||
    s === "attended" ||
    s === "true" ||
    s === "1"
  ) {
    return "Present";
  }
  if (s === "late" || s === "l") {
    return "Late";
  }
  return "Absent";
}

function normalizeAttendanceRows(
  rows: Record<string, unknown>[],
  subjectFacultyMap: Map<string, string>,
  fallbackSubject: string,
): AttendanceLectureRow[] {
  return rows.map((row, index) => {
    const subject = String(
      row.subject || row.subject_name || fallbackSubject || "General",
    ).trim();
    const mappedFaculty = subjectFacultyMap.get(normalizeKey(subject));
    const faculty = resolveFacultyName(
      String(
        row.faculty_name || row.faculty || row.marked_by || mappedFaculty || "",
      ),
      subject,
      index,
    );
    const meta = getSubjectMeta(subject, index);
    const lectureTitle = String(
      row.lecture_title ||
        row.topic ||
        row.session_name ||
        meta.topics[index % meta.topics.length],
    ).trim();
    const lectureDate = String(
      row.lecture_date ||
        row.date ||
        row.created_at ||
        new Date().toISOString(),
    );

    return {
      id: String(row.id ?? `att-${index}`),
      student_id: String(row.student_id ?? ""),
      subject,
      faculty_name: faculty,
      lecture_title: lectureTitle,
      lecture_date: lectureDate,
      time_slot: String(row.time_slot || "10:00 AM – 11:00 AM"),
      room: String(row.room || meta.room),
      status: normalizeLectureStatus(row.status ?? row.is_present),
    };
  });
}

function buildDemoLectures(
  studentId: string,
  targetPct: number,
  subjectList: SubjectRow[],
  fallbackSubject: string,
): AttendanceLectureRow[] {
  const effectiveSubjects =
    subjectList.length > 0
      ? subjectList
      : [
          {
            id: "demo-sub-1",
            name: fallbackSubject || "Computer Networks",
            batch_name: "IT",
            faculty_name: resolveFacultyName(
              "",
              fallbackSubject || "Computer Networks",
              0,
            ),
          },
        ];

  const totalLectures = Math.max(effectiveSubjects.length * 5, 10);
  const clampedPct = Math.max(0, Math.min(100, Math.round(targetPct)));
  const targetAttended = Math.round((clampedPct / 100) * totalLectures);
  const targetAbsent = totalLectures - targetAttended;

  const timeSlots = [
    "09:00 AM – 10:00 AM",
    "10:15 AM – 11:15 AM",
    "11:30 AM – 12:30 PM",
    "02:00 PM – 03:00 PM",
  ];

  const absentIndices = new Set<number>();
  if (targetAbsent > 0) {
    const step = totalLectures / targetAbsent;
    for (let i = 0; i < targetAbsent; i++) {
      absentIndices.add(Math.min(totalLectures - 1, Math.floor(i * step + 1)));
    }
    let fill = 0;
    while (absentIndices.size < targetAbsent && fill < totalLectures) {
      absentIndices.add(fill);
      fill++;
    }
  }

  const baseDate = new Date();
  const rows: AttendanceLectureRow[] = [];

  for (let i = 0; i < totalLectures; i++) {
    const subIndex = i % effectiveSubjects.length;
    const topicIndex = Math.floor(i / effectiveSubjects.length);
    const sub = effectiveSubjects[subIndex];
    const meta = getSubjectMeta(sub.name, subIndex);

    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - (i + 1));
    if (d.getDay() === 0) d.setDate(d.getDate() - 1);

    let status: "Present" | "Absent" | "Late" = "Present";
    if (absentIndices.has(i)) {
      status = "Absent";
    } else if (i === 2 && targetAttended > 3) {
      status = "Late";
    }

    rows.push({
      id: `demo-lec-${studentId}-${i}`,
      student_id: studentId,
      subject: sub.name,
      faculty_name: resolveFacultyName(sub.faculty_name, sub.name, subIndex),
      lecture_title: meta.topics[topicIndex % meta.topics.length],
      lecture_date: d.toISOString(),
      time_slot: timeSlots[subIndex % timeSlots.length],
      room: meta.room,
      status,
    });
  }

  return rows;
}

function getGradeInfo(marks: number) {
  if (marks >= 90)
    return {
      grade: "O",
      label: "Outstanding",
      color: "text-emerald-400 bg-emerald-500/15",
    };
  if (marks >= 80)
    return {
      grade: "A+",
      label: "Distinction",
      color: "text-emerald-400 bg-emerald-500/15",
    };
  if (marks >= 70)
    return {
      grade: "A",
      label: "First Class",
      color: "text-sky-400 bg-sky-500/15",
    };
  if (marks >= 60)
    return {
      grade: "B+",
      label: "Good",
      color: "text-amber-400 bg-amber-500/15",
    };
  if (marks >= 50)
    return {
      grade: "B",
      label: "Pass",
      color: "text-[#FF7A59] bg-[#FF7A59]/15",
    };
  return {
    grade: "F",
    label: "Needs Review",
    color: "text-[#E5252A] bg-[#E5252A]/15",
  };
}

function classifyStudent(s: StudentRow, rules: RuleConfig) {
  const hasHomework = s.assignments > 0;
  const high =
    s.attendance < rules.highAttendanceBelow ||
    s.test3 < rules.highMarksBelow ||
    (hasHomework && s.assignments < rules.highAssignmentsBelow);

  const drop = s.test2 > 0 && s.test2 - s.test3 >= rules.dropAlertPoints;
  const mod =
    !high &&
    (s.attendance < rules.modAttendanceBelow ||
      s.test3 < rules.modMarksBelow ||
      (hasHomework && s.assignments < rules.modAssignmentsBelow) ||
      drop);

  const priority: "High" | "Moderate" | "Low" = high
    ? "High"
    : mod
      ? "Moderate"
      : "Low";

  const reason = high
    ? s.attendance < rules.highAttendanceBelow
      ? `Attendance ${s.attendance}% < ${rules.highAttendanceBelow}%`
      : s.test3 < rules.highMarksBelow
        ? `Marks ${s.test3}% < ${rules.highMarksBelow}%`
        : `Homework ${s.assignments}% < ${rules.highAssignmentsBelow}%`
    : mod
      ? drop
        ? `Dropped ${s.test2 - s.test3}% (T2→T3)`
        : `Watch (${s.attendance}% att / ${s.test3}% marks)`
      : "All metrics on track";

  const guidance = high
    ? "Reach out to your faculty mentor this week to review missed topics and attendance."
    : mod
      ? "Keep steady attendance and revise recent test weak spots with your class."
      : "Great consistency — keep up your current study routine.";

  return { ...s, priority, isDeclining: drop, reason, guidance };
}

function StudentTrendChart({
  gridStroke,
  isDark,
  attCurve,
  marksCurve,
  areaFill,
  animKey,
}: {
  gridStroke: string;
  isDark: boolean;
  attCurve: string;
  marksCurve: string;
  areaFill: string;
  animKey: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(210);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.max(300, Math.round(entries[0]?.contentRect.width || 640));
      setHeight(Math.max(175, Math.min(240, Math.round(w * 0.32))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setFilled(false);
    const timer = setTimeout(() => setFilled(true), 60);
    return () => clearTimeout(timer);
  }, [animKey, height]);

  const clipId = `stu-clip-${animKey}`;
  const gradId = `stu-grad-${animKey}`;

  return (
    <div ref={containerRef} className="w-full">
      <svg
        key={animKey}
        viewBox="0 0 640 220"
        preserveAspectRatio="none"
        style={{ width: "100%", height: `${height}px` }}
        className="block rounded-lg overflow-hidden"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E5252A" stopOpacity="0.42" />
            <stop offset="65%" stopColor="#FF7A59" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#E5252A" stopOpacity="0.0" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect
              x="0"
              y="0"
              height="220"
              width={filled ? 640 : 0}
              style={{
                transition: "width 1000ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </clipPath>
        </defs>

        {[
          { y: 24, label: "100%" },
          { y: 64, label: "80%" },
          { y: 104, label: "60%" },
          { y: 144, label: "40%" },
          { y: 184, label: "0%" },
        ].map((row) => (
          <g key={row.label}>
            <line
              x1="44"
              y1={row.y}
              x2="628"
              y2={row.y}
              stroke={gridStroke}
              strokeDasharray="3 4"
            />
            <text
              x="6"
              y={row.y + 4}
              fontSize="10"
              fill={isDark ? "#71717A" : "#9CA3AF"}
            >
              {row.label}
            </text>
          </g>
        ))}

        <g clipPath={`url(#${clipId})`}>
          <path d={areaFill} fill={`url(#${gradId})`} />
          <path
            d={marksCurve}
            fill="none"
            stroke="#FF7A59"
            strokeWidth="2.4"
            strokeDasharray="6 5"
          />
          <path
            d={attCurve}
            fill="none"
            stroke="#E5252A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>

        {["Test 1", "Test 2", "Test 3", "Current"].map((lbl, idx) => (
          <text
            key={lbl}
            x={115 + idx * 155}
            y="210"
            fontSize="10"
            fill={isDark ? "#71717A" : "#9CA3AF"}
            textAnchor="middle"
          >
            {lbl}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [studentName, setStudentName] = useState("Student");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentCode, setStudentCode] = useState<string | null>(null);
  const [batchName, setBatchName] = useState<string | null>(null);

  const [isDark, setIsDark] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeModule, setActiveModuleState] =
    useState<StudentModuleKey>("overview");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<
    "ALL" | "Present" | "Late" | "Absent"
  >("ALL");

  const validModuleKeys = useMemo(
    () => new Set<StudentModuleKey>(NAV_ITEMS.map((i) => i.key)),
    [],
  );

  const setActiveModule = useCallback((next: StudentModuleKey) => {
    setActiveModuleState(next);
    if (typeof window !== "undefined") {
      const nextHash = `#${next}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState({ module: next }, "", nextHash);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromHash = () => {
      const raw = window.location.hash.replace(/^#/, "") as StudentModuleKey;
      const target: StudentModuleKey = validModuleKeys.has(raw)
        ? raw
        : "overview";
      setActiveModuleState(target);
    };

    const initialRaw = window.location.hash.replace(
      /^#/,
      "",
    ) as StudentModuleKey;
    if (validModuleKeys.has(initialRaw)) {
      setActiveModuleState(initialRaw);
    } else {
      window.history.replaceState({ module: "overview" }, "", "#overview");
    }

    window.addEventListener("popstate", syncFromHash);
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      window.removeEventListener("popstate", syncFromHash);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, [validModuleKeys]);

  const [chartAnimKey, setChartAnimKey] = useState(1);

  const [record, setRecord] = useState<StudentRow | null>(null);
  const [lectures, setLectures] = useState<AttendanceLectureRow[]>([]);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [notes, setNotes] = useState<MentoringNoteRow[]>([]);
  const [rules, setRules] = useState<RuleConfig>(DEFAULT_RULES);

  // Courses, eligibility & resume tracking
  const [tracks, setTracks] = useState<LearningTrack[]>(DEFAULT_LEARNING_TRACKS);
  const [eligibilityOverrides, setEligibilityOverrides] =
    useState<EligibilityOverrideMap>({});
  const [trackProgress, setTrackProgress] = useState<StudentTrackProgress>({
    lastTrackId: null,
    lastOpenedAt: null,
    tracks: {},
  });
  const [lastLoginAt, setLastLoginAt] = useState<string | null>(null);

  const studentProgressKey = useMemo(
    () => (studentCode || record?.id || studentEmail || "").trim().toLowerCase(),
    [studentCode, record?.id, studentEmail],
  );

  useEffect(() => {
    const syncTracks = () => {
      setTracks(loadLearningTracks());
      setEligibilityOverrides(loadEligibilityOverrides());
    };
    syncTracks();
    window.addEventListener("storage", syncTracks);
    return () => window.removeEventListener("storage", syncTracks);
  }, [activeModule]);

  useEffect(() => {
    if (!studentProgressKey) return;
    setTrackProgress(loadStudentProgress(studentProgressKey));
  }, [studentProgressKey]);

  const updateTrackProgress = (next: StudentTrackProgress) => {
    setTrackProgress(next);
    if (studentProgressKey) saveStudentProgress(studentProgressKey, next);
  };

  const handleOpenOrResumeTrack = (track: LearningTrack, moduleIdx?: number) => {
    const prev = trackProgress.tracks[track.id] || {
      lastModuleIndex: 0,
      completedModules: [],
      lastOpenedAt: null,
    };
    const nextIdx =
      typeof moduleIdx === "number" ? moduleIdx : prev.lastModuleIndex;
    const nowIso = new Date().toISOString();
    updateTrackProgress({
      lastTrackId: track.id,
      lastOpenedAt: nowIso,
      tracks: {
        ...trackProgress.tracks,
        [track.id]: {
          ...prev,
          lastModuleIndex: Math.min(
            Math.max(0, nextIdx),
            Math.max(0, track.modules.length - 1),
          ),
          lastOpenedAt: nowIso,
        },
      },
    });
    window.open(track.url, "_blank", "noopener,noreferrer");
  };

  const handleToggleModuleComplete = (track: LearningTrack, idx: number) => {
    const prev = trackProgress.tracks[track.id] || {
      lastModuleIndex: 0,
      completedModules: [],
      lastOpenedAt: null,
    };
    const exists = prev.completedModules.includes(idx);
    const completed = exists
      ? prev.completedModules.filter((i) => i !== idx)
      : [...prev.completedModules, idx].sort((a, b) => a - b);
    const nextStopped = !exists
      ? Math.min(idx + 1, Math.max(0, track.modules.length - 1))
      : idx;
    const nowIso = new Date().toISOString();
    updateTrackProgress({
      lastTrackId: track.id,
      lastOpenedAt: nowIso,
      tracks: {
        ...trackProgress.tracks,
        [track.id]: {
          lastModuleIndex: nextStopped,
          completedModules: completed,
          lastOpenedAt: nowIso,
        },
      },
    });
  };

  const fetchAttendanceForStudent = async (
    targetId: string,
    subjectFacultyMap: Map<string, string>,
    fallbackSubject: string,
  ) => {
    const candidateTables = [
      "attendance_records",
      "attendance_logs",
      "attendance",
    ];

    for (const table of candidateTables) {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .eq("student_id", targetId)
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        return normalizeAttendanceRows(
          data as Record<string, unknown>[],
          subjectFacultyMap,
          fallbackSubject,
        );
      }
    }

    return [];
  };

  const loadStudentData = useCallback(
    async (email: string, profile: ProfileRow | null) => {
      const cleanEmail = email.toLowerCase();
      const code = (profile?.student_code || "").trim().toUpperCase();

      const [stRes, ruleRes, subRes] = await Promise.all([
        supabase.from("students").select("*"),
        supabase.from("rule_configs").select("*").eq("id", 1).maybeSingle(),
        supabase.from("subjects").select("*").order("name"),
      ]);

      if (ruleRes.data) {
        setRules({
          highAttendanceBelow: Number(ruleRes.data.high_attendance_below),
          highMarksBelow: Number(ruleRes.data.high_marks_below),
          highAssignmentsBelow: Number(ruleRes.data.high_assignments_below),
          modAttendanceBelow: Number(ruleRes.data.mod_attendance_below),
          modMarksBelow: Number(ruleRes.data.mod_marks_below),
          modAssignmentsBelow: Number(ruleRes.data.mod_assignments_below),
          dropAlertPoints: Number(ruleRes.data.drop_alert_points),
        });
      }

      const allStudents = (stRes.data as StudentRow[] | null) || [];
      const matched =
        allStudents.find(
          (s) => (s.student_email || "").trim().toLowerCase() === cleanEmail,
        ) ||
        (code
          ? allStudents.find((s) => s.id.trim().toUpperCase() === code)
          : undefined) ||
        null;

      setRecord(matched);
      const targetId = matched?.id || code;

      let resolvedSubjects: SubjectRow[] = [];
      const subjectFacultyMap = new Map<string, string>();

      if (subRes.data) {
        const allSubs = (subRes.data as SubjectRow[]).map((sub, idx) => ({
          ...sub,
          faculty_name: resolveFacultyName(sub.faculty_name, sub.name, idx),
        }));

        allSubs.forEach((sub) => {
          subjectFacultyMap.set(normalizeKey(sub.name), sub.faculty_name);
        });

        const effectiveBatch = normalizeKey(
          matched?.batch_name || profile?.batch_name,
        );
        const studentSubjectKey = normalizeKey(matched?.subject);

        if (effectiveBatch) {
          resolvedSubjects = allSubs.filter(
            (s) => normalizeKey(s.batch_name) === effectiveBatch,
          );
        }

        if (resolvedSubjects.length === 0 && studentSubjectKey) {
          resolvedSubjects = allSubs.filter(
            (s) => normalizeKey(s.name) === studentSubjectKey,
          );
        }

        if (resolvedSubjects.length === 0 && !effectiveBatch) {
          resolvedSubjects = allSubs;
        }

        setSubjects(resolvedSubjects);
      }

      if (targetId) {
        const [exRes, noteRes, attRows] = await Promise.all([
          supabase
            .from("exam_results")
            .select("*")
            .eq("student_id", targetId)
            .order("created_at", { ascending: false }),
          supabase
            .from("mentoring_notes")
            .select("*")
            .eq("student_id", targetId)
            .order("created_at", { ascending: false }),
          fetchAttendanceForStudent(
            targetId,
            subjectFacultyMap,
            matched?.subject ||
              resolvedSubjects[0]?.name ||
              "Computer Networks",
          ),
        ]);

        if (exRes.data) setExams(exRes.data as ExamRow[]);
        if (noteRes.data) setNotes(noteRes.data as MentoringNoteRow[]);

        if (attRows.length > 0) {
          setLectures(attRows);
        } else if (matched) {
          setLectures(
            buildDemoLectures(
              targetId,
              matched.attendance,
              resolvedSubjects,
              matched.subject,
            ),
          );
        } else {
          setLectures([]);
        }
      } else {
        setLectures([]);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    async function verify() {
      const current = await getCurrentSessionUser();
      if (!active) return;
      if (!current) {
        hideGlobalLoader();
        router.replace("/login");
        return;
      }
      if (current.role !== "student" && current.role !== "admin") {
        hideGlobalLoader();
        router.replace(ROLE_ROUTES[current.role]);
        return;
      }

      const email = (current.user.email ?? "").toLowerCase();
      setStudentEmail(email);
      setStudentName(current.fullName || "Student");

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("email", email)
        .maybeSingle();

      const profileRow = (prof as ProfileRow | null) || null;
      setStudentCode(profileRow?.student_code || null);
      setBatchName(profileRow?.batch_name || null);
      const loginKey = (profileRow?.student_code || email).trim().toLowerCase();
      setLastLoginAt(
        recordAndGetLastLogin(loginKey, current.user.last_sign_in_at),
      );

      await loadStudentData(email, profileRow);
      if (!active) return;
      setAuthorized(true);
      hideGlobalLoader();
    }
    verify();
    return () => {
      active = false;
    };
  }, [router, loadStudentData]);

  useEffect(() => {
    if (!authorized || !studentEmail) return;
    const refresh = () =>
      loadStudentData(studentEmail, {
        id: "",
        email: studentEmail,
        role: "student",
        full_name: studentName,
        batch_name: batchName,
        student_code: studentCode,
      });

    const channel = supabase
      .channel("stride-student-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mentoring_notes" },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendance_records" },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subjects" },
        refresh,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    authorized,
    studentEmail,
    studentName,
    batchName,
    studentCode,
    loadStudentData,
  ]);

  const attendanceSummary = useMemo(() => {
    const total = lectures.length;
    const attended = lectures.filter(
      (l) => l.status === "Present" || l.status === "Late",
    ).length;
    const late = lectures.filter((l) => l.status === "Late").length;
    const absent = lectures.filter((l) => l.status === "Absent").length;
    const calculatedPct =
      total > 0
        ? Math.round((attended / total) * 100)
        : (record?.attendance ?? 0);

    return {
      total,
      attended,
      late,
      absent,
      percentage: record?.attendance ?? calculatedPct,
      calculatedPct,
    };
  }, [lectures, record]);

  const subjectBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        subject: string;
        code: string;
        credits: number;
        room: string;
        batch: string;
        faculty: string;
        attended: number;
        total: number;
        percentage: number;
      }
    >();

    subjects.forEach((sub, idx) => {
      const meta = getSubjectMeta(sub.name, idx);
      map.set(normalizeKey(sub.name), {
        subject: sub.name,
        code: meta.code,
        credits: meta.credits,
        room: meta.room,
        batch: sub.batch_name || record?.batch_name || batchName || "IT",
        faculty: resolveFacultyName(sub.faculty_name, sub.name, idx),
        attended: 0,
        total: 0,
        percentage: record?.attendance ?? 0,
      });
    });

    if (record?.subject && !map.has(normalizeKey(record.subject))) {
      const meta = getSubjectMeta(record.subject, map.size);
      map.set(normalizeKey(record.subject), {
        subject: record.subject,
        code: meta.code,
        credits: meta.credits,
        room: meta.room,
        batch: record.batch_name || batchName || "IT",
        faculty: meta.faculty,
        attended: 0,
        total: 0,
        percentage: record.attendance,
      });
    }

    lectures.forEach((lec, idx) => {
      const key = normalizeKey(lec.subject);
      const meta = getSubjectMeta(lec.subject, idx);
      const existing = map.get(key) || {
        subject: lec.subject,
        code: meta.code,
        credits: meta.credits,
        room: lec.room || meta.room,
        batch: record?.batch_name || batchName || "IT",
        faculty: resolveFacultyName(lec.faculty_name, lec.subject, idx),
        attended: 0,
        total: 0,
        percentage: 0,
      };

      existing.total += 1;
      if (lec.status === "Present" || lec.status === "Late") {
        existing.attended += 1;
      }

      map.set(key, existing);
    });

    return Array.from(map.values()).map((item) => ({
      ...item,
      percentage:
        item.total > 0
          ? Math.round((item.attended / item.total) * 100)
          : (record?.attendance ?? 0),
    }));
  }, [subjects, lectures, record, batchName]);

  const filteredLectures = useMemo(() => {
    return lectures.filter((l) => {
      const matchSub =
        selectedSubjectFilter === "ALL" ||
        normalizeKey(l.subject) === normalizeKey(selectedSubjectFilter);
      const matchStatus =
        selectedStatusFilter === "ALL" || l.status === selectedStatusFilter;
      return matchSub && matchStatus;
    });
  }, [lectures, selectedSubjectFilter, selectedStatusFilter]);

  const displayExams = useMemo<ExamRow[]>(() => {
    if (exams.length > 0) return exams;
    if (!record) return [];

    const mainSub =
      record.subject || subjectBreakdown[0]?.subject || "Computer Networks";
    const otherSub =
      subjectBreakdown.find(
        (s) => normalizeKey(s.subject) !== normalizeKey(mainSub),
      )?.subject || "DBMS";

    return [
      {
        id: "demo-ex-1",
        student_id: record.id,
        subject: mainSub,
        exam_name: "Internal Assessment 3 (Unit Test 3)",
        marks: record.test3 || 78,
        max_marks: 100,
        exam_date: new Date(Date.now() - 5 * 86400000).toISOString(),
      },
      {
        id: "demo-ex-2",
        student_id: record.id,
        subject: mainSub,
        exam_name: "Internal Assessment 2 (Mid-Sem)",
        marks: record.test2 || 74,
        max_marks: 100,
        exam_date: new Date(Date.now() - 22 * 86400000).toISOString(),
      },
      {
        id: "demo-ex-3",
        student_id: record.id,
        subject: otherSub,
        exam_name: "Internal Assessment 1 (Unit Test 1)",
        marks: record.test1 || 72,
        max_marks: 100,
        exam_date: new Date(Date.now() - 40 * 86400000).toISOString(),
      },
      {
        id: "demo-ex-4",
        student_id: record.id,
        subject: subjectBreakdown[1]?.subject || "Data Structures",
        exam_name: "Practical Lab Evaluation",
        marks: Math.min(96, Math.max(68, (record.assignments || 80) + 4)),
        max_marks: 100,
        exam_date: new Date(Date.now() - 12 * 86400000).toISOString(),
      },
    ];
  }, [exams, record, subjectBreakdown]);

  const examStats = useMemo(() => {
    if (displayExams.length === 0) {
      return { avg: 0, highest: 0, passed: 0, cgpa: "0.00" };
    }
    const total = displayExams.reduce((sum, e) => sum + e.marks, 0);
    const avg = Math.round(total / displayExams.length);
    const highest = Math.max(...displayExams.map((e) => e.marks));
    const passed = displayExams.filter((e) => e.marks >= 40).length;
    const cgpa = Math.min(10, avg / 9.5).toFixed(2);
    return { avg, highest, passed, cgpa };
  }, [displayExams]);

  const displayNotes = useMemo<MentoringNoteRow[]>(() => {
    if (notes.length > 0) return notes;
    if (!record) return [];

    const leadFaculty =
      subjectBreakdown[0]?.faculty || resolveFacultyName("", record.subject, 0);
    const secondFaculty = subjectBreakdown[1]?.faculty || "Dr. Sneha Deshmukh";

    return [
      {
        id: "demo-note-1",
        student_id: record.id,
        author: leadFaculty,
        role: "Faculty Mentor",
        subject: record.subject || "Computer Networks",
        note: `Good consistency with ${record.attendance}% attendance. Keep revising routing protocols and lab exercises ahead of the semester practicals.`,
        created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
      {
        id: "demo-note-2",
        student_id: record.id,
        author: secondFaculty,
        role: "Subject Coordinator",
        subject: subjectBreakdown[1]?.subject || "DBMS",
        note: "Strong participation in lab sessions. Ensure all remaining SQL normalization assignment sheets are submitted before Friday.",
        created_at: new Date(Date.now() - 11 * 86400000).toISOString(),
      },
    ];
  }, [notes, record, subjectBreakdown]);

  const primaryFaculty = useMemo(() => {
    if (record?.subject) {
      const match = subjectBreakdown.find(
        (s) => normalizeKey(s.subject) === normalizeKey(record.subject),
      );
      if (match?.faculty) return match.faculty;
    }
    const unique = Array.from(
      new Set(subjectBreakdown.map((s) => s.faculty).filter(Boolean)),
    );
    if (unique.length > 0) return unique[0];
    return "Dr. Priya Nair";
  }, [record, subjectBreakdown]);

  const analysis = useMemo(() => {
    if (!record) return null;
    return classifyStudent(record, rules);
  }, [record, rules]);

  const subjectRecommendations = useMemo(() => {
    interface SubjectRec {
      subject: string;
      faculty: string;
      marks: number;
      attendance: number | null;
      assignments: number | null;
      scoreDrop: number;
      status: "High" | "Moderate" | "Low";
      statusLabel: string;
      gapToTarget: number;
      reason: string;
      tips: string[];
      source: string;
    }

    const breakdownBySubject = new Map<
      string,
      { faculty: string; percentage: number }
    >();
    for (const sub of subjectBreakdown) {
      breakdownBySubject.set(normalizeKey(sub.subject), {
        faculty: sub.faculty,
        percentage: sub.percentage,
      });
    }

    const evaluate = (params: {
      subject: string;
      marks: number;
      attendance: number | null;
      assignments: number | null;
      test2?: number;
      source: string;
    }): SubjectRec => {
      const { subject, marks, attendance, assignments, test2, source } = params;
      const bd = breakdownBySubject.get(normalizeKey(subject));
      const faculty = bd?.faculty || primaryFaculty || "your subject faculty";
      const scoreDrop =
        typeof test2 === "number" && test2 > 0 ? Math.max(0, test2 - marks) : 0;
      const isDeclining = scoreDrop >= rules.dropAlertPoints;
      const hasAtt = attendance !== null;
      const hasHw = assignments !== null && assignments > 0;

      const isHigh =
        marks < rules.highMarksBelow ||
        (hasAtt && attendance < rules.highAttendanceBelow) ||
        (hasHw && assignments < rules.highAssignmentsBelow);

      const isMod =
        !isHigh &&
        (marks < rules.modMarksBelow ||
          (hasAtt && attendance < rules.modAttendanceBelow) ||
          (hasHw && assignments < rules.modAssignmentsBelow) ||
          isDeclining);

      const status: "High" | "Moderate" | "Low" = isHigh
        ? "High"
        : isMod
          ? "Moderate"
          : "Low";

      const statusLabel = isHigh
        ? "Weak · Focus First"
        : isMod
          ? "Needs Practice"
          : "Strong · On Track";

      const gapToTarget = Math.max(0, rules.modMarksBelow - marks);

      const reasons: string[] = [];
      const tips: string[] = [];

      if (marks < rules.highMarksBelow) {
        reasons.push(`Marks ${marks}% < ${rules.highMarksBelow}%`);
        tips.push(
          `Revisit core fundamentals in ${subject} and practice solved examples (+${gapToTarget}% needed to reach ${rules.modMarksBelow}%).`,
        );
        tips.push(
          `Book a quick 1-on-1 doubt-clearing session with ${faculty} before the next assessment.`,
        );
      } else if (marks < rules.modMarksBelow) {
        reasons.push(`Marks ${marks}% < ${rules.modMarksBelow}% target`);
        tips.push(
          `Revise weak chapters in ${subject} and attempt 2–3 mock questions daily (+${gapToTarget}% to hit target).`,
        );
      }

      if (isDeclining) {
        reasons.push(`Score dropped ${scoreDrop} pts (T2 → T3)`);
        tips.push(
          `Compare your Test 2 and Test 3 papers in ${subject} to spot the exact topics where marks slipped.`,
        );
      }

      if (hasAtt && attendance < rules.highAttendanceBelow) {
        reasons.push(
          `Attendance ${attendance}% < ${rules.highAttendanceBelow}%`,
        );
        tips.push(
          `Prioritize attending every upcoming ${subject} lecture to push attendance back above ${rules.modAttendanceBelow}%.`,
        );
      } else if (hasAtt && attendance < rules.modAttendanceBelow) {
        reasons.push(
          `Attendance ${attendance}% < ${rules.modAttendanceBelow}%`,
        );
        tips.push(
          `Catch up on missed ${subject} class notes with a classmate and avoid skipping upcoming labs/lectures.`,
        );
      }

      if (hasHw && assignments < rules.highAssignmentsBelow) {
        reasons.push(
          `Assignments ${assignments}% < ${rules.highAssignmentsBelow}%`,
        );
        tips.push(
          `Complete and submit pending ${subject} assignments right away — homework practice directly boosts exam marks.`,
        );
      } else if (hasHw && assignments < rules.modAssignmentsBelow) {
        reasons.push(
          `Assignments ${assignments}% < ${rules.modAssignmentsBelow}%`,
        );
        tips.push(
          `Finish remaining ${subject} practice sheets on schedule to reach ${rules.modAssignmentsBelow}%+.`,
        );
      }

      if (tips.length === 0) {
        tips.push(
          `Great work in ${subject}! Keep revising weekly and consider helping peers in a study group.`,
        );
      }

      return {
        subject,
        faculty,
        marks,
        attendance,
        assignments,
        scoreDrop,
        status,
        statusLabel,
        gapToTarget,
        reason:
          reasons.length > 0 ? reasons.join(" · ") : "All metrics on track",
        tips,
        source,
      };
    };

    const recMap = new Map<string, SubjectRec>();

    if (record?.subject) {
      recMap.set(
        normalizeKey(record.subject),
        evaluate({
          subject: record.subject,
          marks: record.test3,
          attendance: record.attendance,
          assignments: record.assignments,
          test2: record.test2,
          source: "Academic Record",
        }),
      );
    }

    const examGroups = new Map<string, { name: string; marks: number[] }>();
    for (const ex of displayExams) {
      const subj = (ex.subject || "General").trim();
      const key = normalizeKey(subj);
      const existing = examGroups.get(key) ?? { name: subj, marks: [] };
      existing.marks.push(Number(ex.marks) || 0);
      examGroups.set(key, existing);
    }

    for (const [key, group] of examGroups.entries()) {
      const avgMarks = Math.round(
        group.marks.reduce((a, b) => a + b, 0) / group.marks.length,
      );
      const bd = breakdownBySubject.get(key);
      const isPrimary = record?.subject && normalizeKey(record.subject) === key;
      recMap.set(
        key,
        evaluate({
          subject: group.name,
          marks: avgMarks,
          attendance: bd?.percentage ?? record?.attendance ?? null,
          assignments: isPrimary ? record.assignments : null,
          test2: isPrimary ? record.test2 : undefined,
          source: `${group.marks.length} Assessment${group.marks.length === 1 ? "" : "s"}`,
        }),
      );
    }

    const priorityRank = { High: 0, Moderate: 1, Low: 2 };
    return Array.from(recMap.values()).sort((a, b) => {
      const rankDiff = priorityRank[a.status] - priorityRank[b.status];
      if (rankDiff !== 0) return rankDiff;
      return a.marks - b.marks;
    });
  }, [record, displayExams, subjectBreakdown, primaryFaculty, rules]);

  const weakCount = subjectRecommendations.filter(
    (s) => s.status === "High",
  ).length;
  const practiceCount = subjectRecommendations.filter(
    (s) => s.status === "Moderate",
  ).length;
  const strongCount = subjectRecommendations.filter(
    (s) => s.status === "Low",
  ).length;
  const weakestSubject = subjectRecommendations[0] ?? null;

  const weeklyActionPlan = useMemo(() => {
    const plan: string[] = [];
    if (weakestSubject && weakestSubject.status !== "Low") {
      plan.push(
        `Dedicate 45–60 minutes daily this week to ${weakestSubject.subject} (currently ${weakestSubject.marks}%).`,
      );
    }
    if (record && record.attendance < rules.modAttendanceBelow) {
      plan.push(
        `Aim for 100% class attendance over the next 2 weeks to lift attendance from ${record.attendance}% toward ${rules.modAttendanceBelow}%+.`,
      );
    }
    if (
      record &&
      record.assignments > 0 &&
      record.assignments < rules.modAssignmentsBelow
    ) {
      plan.push(
        `Clear pending assignments to move homework completion from ${record.assignments}% above ${rules.modAssignmentsBelow}%.`,
      );
    }
    if (
      record &&
      record.test2 > 0 &&
      record.test2 - record.test3 >= rules.dropAlertPoints
    ) {
      plan.push(
        `Review mistakes from your latest test (dropped ${record.test2 - record.test3} pts) and schedule a quick check-in with ${primaryFaculty}.`,
      );
    }
    if (plan.length === 0) {
      plan.push(
        "Maintain your consistent attendance and weekly revision schedule across all subjects.",
      );
      plan.push(
        "Attempt timed mock tests to push your strongest subjects even higher.",
      );
    }
    return plan;
  }, [weakestSubject, record, rules, primaryFaculty]);

  const trendPaths = useMemo(() => {
    const toY = (pct: number) =>
      Math.max(24, Math.min(184, 184 - (pct / 100) * 160));
    const mPts = [
      record?.test1 ?? 0,
      record?.test2 ?? 0,
      record?.test3 ?? 0,
      record?.assignments ?? 0,
    ].map(toY);
    const att = attendanceSummary.percentage;
    const aPts = [att, att, att, att].map(toY);
    const xs = [55, 225, 425, 620];
    const marksCurve = `M ${xs[0]} ${mPts[0]} C 145 ${mPts[0] - 8}, 160 ${mPts[1] + 6}, ${xs[1]} ${mPts[1]} C 320 ${mPts[1] - 10}, 355 ${mPts[2] + 8}, ${xs[2]} ${mPts[2]} C 520 ${mPts[2] - 8}, 570 ${mPts[3] + 4}, ${xs[3]} ${mPts[3]}`;
    const attCurve = `M ${xs[0]} ${aPts[0]} L ${xs[3]} ${aPts[3]}`;
    const areaFill = `${marksCurve} L ${xs[3]} 184 L ${xs[0]} 184 Z`;
    return { marksCurve, attCurve, areaFill };
  }, [record, attendanceSummary.percentage]);

  if (!authorized) return null;

  const t = {
    page: isDark ? "bg-[#09090B] text-white" : "bg-[#F7F8FA] text-neutral-900",
    side: isDark
      ? "bg-[#0E0E11] border-neutral-800/80"
      : "bg-white border-neutral-200",
    card: isDark
      ? "bg-[#121215] border-neutral-800/90"
      : "bg-white border-neutral-200/90",
    subCard: isDark
      ? "bg-[#0B0B0D] border-neutral-800"
      : "bg-[#F9FAFB] border-neutral-200",
    activeNav: isDark
      ? "bg-[#1A1A1F] text-white border border-neutral-800"
      : "bg-white text-neutral-900 border border-neutral-200",
    idleNav: isDark
      ? "text-neutral-400 hover:text-white hover:bg-neutral-800/50"
      : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100",
    input: isDark
      ? "bg-[#0B0B0D] border-neutral-800 text-white"
      : "bg-white border-neutral-200 text-neutral-900",
    btnGhost: isDark
      ? "bg-[#16161A] hover:bg-[#1F1F25] border-neutral-800 text-neutral-200"
      : "bg-white hover:bg-neutral-50 border-neutral-200 text-neutral-700",
    muted: isDark ? "text-neutral-400" : "text-neutral-500",
    grid: isDark ? "#232329" : "#EAECEF",
    divider: isDark ? "divide-neutral-800/70" : "divide-neutral-200",
    theadBorder: isDark ? "border-neutral-800" : "border-neutral-200",
    track: isDark ? "bg-neutral-800" : "bg-neutral-200",
  };

  const mobileQuickActions: {
    label: string;
    icon: React.ElementType;
    accent: string;
    onClick: () => void;
  }[] = [
    {
      label: "Eligibility",
      icon: ShieldCheck,
      accent: "text-purple-400 bg-purple-500/15",
      onClick: () => setActiveModule("eligibility"),
    },
    {
      label: "Tips",
      icon: Lightbulb,
      accent: "text-[#FF7A59] bg-[#FF7A59]/15",
      onClick: () => setActiveModule("recommendations"),
    },
    {
      label: "Attendance",
      icon: CalendarCheck,
      accent: "text-emerald-400 bg-emerald-500/15",
      onClick: () => setActiveModule("attendance"),
    },
    {
      label: "Exams",
      icon: Award,
      accent: "text-amber-400 bg-amber-500/15",
      onClick: () => setActiveModule("exams"),
    },
    {
      label: "Notes",
      icon: MessageSquareText,
      accent: "text-[#E5252A] bg-[#E5252A]/15",
      onClick: () => setActiveModule("notes"),
    },
    {
      label: "Courses",
      icon: Compass,
      accent: "text-emerald-400 bg-emerald-500/15",
      onClick: () => setActiveModule("courses"),
    },
    {
      label: "Tips",
      icon: Lightbulb,
      accent: "text-[#FF7A59] bg-[#FF7A59]/15",
      onClick: () => setActiveModule("recommendations"),
    },
    {
      label: "Eligibility",
      icon: ShieldCheck,
      accent: "text-violet-400 bg-violet-500/15",
      onClick: () => setActiveModule("eligibility"),
    },
    {
      label: "Subjects",
      icon: BookOpen,
      accent: "text-sky-400 bg-sky-500/15",
      onClick: () => setActiveModule("subjects"),
    },
  ];

  const priorityColor =
    analysis?.priority === "High"
      ? "text-[#E5252A]"
      : analysis?.priority === "Moderate"
        ? "text-[#FF7A59]"
        : "text-emerald-400";

  return (
    <div className={`min-h-screen w-full flex ${t.page}`}>
      <aside
        aria-label="Student navigation"
        className={`hidden md:flex flex-col fixed inset-y-0 left-0 z-30 border-r transition-all duration-300 ${t.side} ${
          sidebarCollapsed ? "w-[76px]" : "w-60"
        }`}
      >
        <div
          className={`flex items-center border-b border-inherit shrink-0 ${
            sidebarCollapsed
              ? "flex-col justify-center gap-2 py-3 px-2"
              : "h-16 px-3.5 justify-between gap-2"
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_0_16px_rgba(229,37,42,0.45)]">
              S
            </div>
            {!sidebarCollapsed && (
              <span className="text-base font-bold tracking-tight truncate">
                STRIDE
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            className={`w-8 h-8 inline-flex items-center justify-center rounded-lg border shrink-0 cursor-pointer ${t.btnGhost}`}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {!sidebarCollapsed && (
            <p className={`px-2.5 mb-1.5 text-[11px] font-medium ${t.muted}`}>
              Student
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveModule(item.key)}
                className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active ? t.activeNav : t.idleNav
                } ${sidebarCollapsed ? "justify-center" : ""}`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? "text-[#E5252A]" : ""}`}
                />
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-3 pb-3 pt-2 border-t border-inherit space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${t.idleNav} ${
              sidebarCollapsed ? "justify-center" : ""
            }`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Moon className="w-4 h-4 text-[#E5252A] shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
            )}
          </button>

          <div
            className={`pt-2 border-t border-inherit flex items-center ${
              sidebarCollapsed ? "justify-center" : "justify-between px-1.5"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#10B981]/20 border border-[#10B981]/40 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                {studentName.slice(0, 2).toUpperCase()}
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">
                    {studentName}
                  </p>
                  <span className="text-[10px] text-emerald-400">
                    {record?.id || studentCode || "Student"}
                  </span>
                </div>
              )}
            </div>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                  router.push("/login");
                }}
                title="Log out"
                className="p-1.5 rounded-lg text-[#E5252A] hover:bg-[#E5252A]/10 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div
        className={`flex-1 min-w-0 pb-20 md:pb-8 transition-all duration-300 ${
          sidebarCollapsed ? "md:ml-[76px]" : "md:ml-60"
        }`}
      >
        <header className="px-4 sm:px-5 py-4 border-b border-neutral-800/60 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold truncate">
              Hi, {studentName}
            </h1>
            <p className={`text-xs truncate ${t.muted}`}>
              Batch {record?.batch_name || batchName || "IT"} ·{" "}
              {record?.subject ||
                subjectBreakdown[0]?.subject ||
                "Computer Networks"}{" "}
              · Mentor: {primaryFaculty}
            </p>
          </div>

          <div className="md:hidden flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModule("notes")}
              aria-label="Mentoring Notes"
              title="Mentoring Notes"
              className={`relative p-2 rounded-lg border cursor-pointer shrink-0 ${t.btnGhost}`}
            >
              <Bell className="w-4 h-4" />
              {displayNotes.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E5252A] text-white text-[9px] font-bold flex items-center justify-center">
                  {displayNotes.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="Toggle theme"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className={`p-2 rounded-lg border cursor-pointer shrink-0 ${t.btnGhost}`}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#E5252A]" />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOutUser();
                router.push("/login");
              }}
              aria-label="Log out"
              title="Log out"
              className="p-2 rounded-lg border border-[#E5252A]/40 bg-[#E5252A]/10 text-[#E5252A] hover:bg-[#E5252A]/20 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-5 space-y-5">
          {!record && activeModule === "overview" && (
            <div
              className={`rounded-xl border p-6 text-xs space-y-1 ${t.card}`}
            >
              <p className="font-bold text-sm">No Academic Record Linked Yet</p>
              <p className={t.muted}>
                Signed in as {studentEmail}. Once Admin or Faculty links your
                student ID ({studentCode || "STU-xxx"}), your attendance, marks,
                and mentoring notes appear here automatically.
              </p>
            </div>
          )}

          {record && activeModule === "overview" && (
            <>
              {/* Mobile-Only Banking-Style Quick Actions (4 icons per row) */}
              <section
                aria-label="Quick actions"
                className={`md:hidden rounded-xl border p-3.5 space-y-3 ${t.card}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Quick Actions</span>
                  <span className={`text-[11px] font-medium ${t.muted}`}>
                    {record.id || studentCode || "Student"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-y-3 gap-x-2">
                  {mobileQuickActions.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.onClick}
                        className="flex flex-col items-center justify-center gap-1.5 cursor-pointer group"
                      >
                        <span
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-transform active:scale-95 ${item.accent}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="text-[10px] font-medium truncate max-w-full">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  onClick={() => setActiveModule("attendance")}
                  className={`rounded-xl border p-4 text-left transition hover:border-[#E5252A]/60 cursor-pointer ${t.card}`}
                >
                  <span className={`text-xs ${t.muted}`}>Attendance</span>
                  <p className="text-2xl font-bold mt-2">
                    {attendanceSummary.percentage}%
                  </p>
                  <p className={`text-[11px] mt-1 ${t.muted}`}>
                    {attendanceSummary.attended}/{attendanceSummary.total}{" "}
                    lectures attended
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModule("exams")}
                  className={`rounded-xl border p-4 text-left transition hover:border-[#E5252A]/60 cursor-pointer ${t.card}`}
                >
                  <span className={`text-xs ${t.muted}`}>Latest Marks</span>
                  <p className="text-2xl font-bold mt-2 text-[#E5252A]">
                    {record.test3}%
                  </p>
                  <p className={`text-[11px] mt-1 ${t.muted}`}>
                    {record.subject}
                  </p>
                </button>
                <div className={`rounded-xl border p-4 ${t.card}`}>
                  <span className={`text-xs ${t.muted}`}>Homework</span>
                  <p className="text-2xl font-bold mt-2 text-[#FF7A59]">
                    {record.assignments}%
                  </p>
                  <p className={`text-[11px] mt-1 ${t.muted}`}>
                    Completion rate
                  </p>
                </div>
                <div className={`rounded-xl border p-4 ${t.card}`}>
                  <span className={`text-xs ${t.muted}`}>Support Status</span>
                  <p className={`text-2xl font-bold mt-2 ${priorityColor}`}>
                    {analysis?.priority}
                  </p>
                  <p className={`text-[11px] mt-1 truncate ${t.muted}`}>
                    Mentor: {primaryFaculty}
                  </p>
                </div>
              </section>

              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  className={`lg:col-span-8 rounded-xl border p-5 space-y-4 ${t.card}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold">
                      Assessment Progression (T1 → T2 → T3 vs. Attendance)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setChartAnimKey((k) => k + 1)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${t.btnGhost}`}
                    >
                      Replay Fill
                    </button>
                  </div>
                  <StudentTrendChart
                    gridStroke={t.grid}
                    isDark={isDark}
                    attCurve={trendPaths.attCurve}
                    marksCurve={trendPaths.marksCurve}
                    areaFill={trendPaths.areaFill}
                    animKey={chartAnimKey}
                  />
                </div>

                <div
                  className={`lg:col-span-4 rounded-xl border p-5 flex flex-col justify-between space-y-4 ${t.card}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold">
                        Why This Category?
                      </h2>
                      <span className="px-2 py-0.5 rounded-md bg-[#E5252A]/15 text-[#ff6b5a] text-[10px] font-semibold">
                        Rule Check
                      </span>
                    </div>
                    <div className={`p-3.5 rounded-xl border ${t.subCard}`}>
                      <div className="flex items-center gap-2 text-xs font-bold">
                        {analysis?.priority === "Low" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-[#FF7A59]" />
                        )}
                        <span>{analysis?.reason}</span>
                      </div>
                      <p className={`text-xs mt-1.5 ${t.muted}`}>
                        {analysis?.guidance}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border text-xs ${t.subCard}`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Faculty Mentor</span>
                    </div>
                    <p className="text-xs font-medium mt-1">{primaryFaculty}</p>
                    <p className={`text-[11px] mt-1 ${t.muted}`}>
                      Mentoring Notes: {displayNotes.length} · Enrolled
                      Subjects: {subjectBreakdown.length}
                    </p>
                  </div>
                </div>
              </section>

              {weakestSubject && (
                <section
                  className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    weakestSubject.status === "High"
                      ? "border-[#E5252A]/45 bg-[#E5252A]/5"
                      : weakestSubject.status === "Moderate"
                        ? "border-[#FF7A59]/45 bg-[#FF7A59]/5"
                        : "border-emerald-500/35 bg-emerald-500/5"
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Lightbulb
                        className={`w-4 h-4 shrink-0 ${
                          weakestSubject.status === "High"
                            ? "text-[#E5252A]"
                            : weakestSubject.status === "Moderate"
                              ? "text-[#FF7A59]"
                              : "text-emerald-400"
                        }`}
                      />
                      <h2 className="text-sm font-semibold">
                        {weakestSubject.status === "Low"
                          ? "Recommended Next Step"
                          : `Focus Area: ${weakestSubject.subject}`}
                      </h2>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          weakestSubject.status === "High"
                            ? "bg-[#E5252A]/20 text-[#ff6b5a]"
                            : weakestSubject.status === "Moderate"
                              ? "bg-[#FF7A59]/20 text-[#ffb09c]"
                              : "bg-emerald-500/20 text-emerald-400"
                        }`}
                      >
                        {weakestSubject.statusLabel} · {weakestSubject.marks}%
                      </span>
                    </div>
                    <p className={`text-xs ${t.muted}`}>
                      {weakestSubject.tips[0]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModule("recommendations")}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer shrink-0 transition"
                  >
                    View Recommendations
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </section>
              )}

              {(() => {
                const enabledTracks = tracks.filter((tr) => tr.enabled);
                const resumeTrack =
                  enabledTracks.find(
                    (tr) => tr.id === trackProgress.lastTrackId,
                  ) || enabledTracks[0];
                if (!resumeTrack) return null;
                const elig = checkTrackEligibility({
                  studentId: record?.id || studentCode || "",
                  studentEmail,
                  attendance: attendanceSummary.percentage,
                  track: resumeTrack,
                  overrides: eligibilityOverrides,
                });
                const prog = trackProgress.tracks[resumeTrack.id];
                const stoppedIdx = prog?.lastModuleIndex ?? 0;
                const stoppedName =
                  resumeTrack.modules[stoppedIdx] || resumeTrack.modules[0];
                return (
                  <section
                    className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${t.card}`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlayCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        <h2 className="text-sm font-semibold">
                          {prog
                            ? `Continue: ${resumeTrack.title}`
                            : `Start Course: ${resumeTrack.title}`}
                        </h2>
                        <span className={`text-[11px] ${t.muted}`}>
                          Last login: {formatTimestamp(lastLoginAt)}
                        </span>
                      </div>
                      <p className={`text-xs ${t.muted}`}>
                        {elig.eligible
                          ? `Resume at module ${stoppedIdx + 1}: ${stoppedName}`
                          : elig.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveModule("courses")}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer shrink-0 transition ${t.btnGhost}`}
                    >
                      {elig.eligible ? "Open Courses" : "Check Eligibility"}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </section>
                );
              })()}
            </>
          )}

          {/* COURSES (Resume + Eligibility + Last Login) */}
          {activeModule === "courses" && (() => {
            const visibleTracks = tracks.filter((tr) => tr.enabled);
            const activeResumeTrack =
              visibleTracks.find((tr) => tr.id === trackProgress.lastTrackId) ||
              null;
            const resumeProg = activeResumeTrack
              ? trackProgress.tracks[activeResumeTrack.id]
              : undefined;
            const resumeEligible = activeResumeTrack
              ? checkTrackEligibility({
                  studentId: record?.id || studentCode || "",
                  studentEmail,
                  attendance: attendanceSummary.percentage,
                  track: activeResumeTrack,
                  overrides: eligibilityOverrides,
                }).eligible
              : false;
            const completedTotal = visibleTracks.reduce(
              (acc, tr) =>
                acc + (trackProgress.tracks[tr.id]?.completedModules.length || 0),
              0,
            );
            const modulesTotal = visibleTracks.reduce(
              (acc, tr) => acc + tr.modules.length,
              0,
            );

            return (
              <div className="space-y-5">
                <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className={`rounded-xl border p-4 ${t.card}`}>
                    <span className={`text-xs ${t.muted}`}>Last Login</span>
                    <p className="text-sm font-bold mt-2">
                      {formatTimestamp(lastLoginAt)}
                    </p>
                  </div>
                  <div className={`rounded-xl border p-4 ${t.card}`}>
                    <span className={`text-xs ${t.muted}`}>
                      Last Course Activity
                    </span>
                    <p className="text-sm font-bold mt-2 text-[#FF7A59]">
                      {trackProgress.lastOpenedAt
                        ? formatTimestamp(trackProgress.lastOpenedAt)
                        : "Not started yet"}
                    </p>
                  </div>
                  <div className={`rounded-xl border p-4 ${t.card}`}>
                    <span className={`text-xs ${t.muted}`}>
                      Overall Progress
                    </span>
                    <p className="text-sm font-bold mt-2 text-emerald-400">
                      {completedTotal} / {modulesTotal} modules completed
                    </p>
                  </div>
                </section>

                {activeResumeTrack && resumeEligible && (
                  <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400">
                        Resume Where You Left Off
                      </p>
                      <h2 className="text-base font-bold">
                        {activeResumeTrack.title}
                      </h2>
                      <p className={`text-xs ${t.muted}`}>
                        Stopped at Module{" "}
                        {(resumeProg?.lastModuleIndex ?? 0) + 1}:{" "}
                        <span className="font-semibold text-inherit">
                          {activeResumeTrack.modules[
                            resumeProg?.lastModuleIndex ?? 0
                          ] || activeResumeTrack.modules[0]}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenOrResumeTrack(
                          activeResumeTrack,
                          resumeProg?.lastModuleIndex ?? 0,
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer shrink-0 transition"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Resume Course
                    </button>
                  </section>
                )}

                {visibleTracks.length === 0 ? (
                  <div
                    className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
                  >
                    No courses are currently enabled by your faculty.
                  </div>
                ) : (
                  <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {visibleTracks.map((tr) => {
                      const elig = checkTrackEligibility({
                        studentId: record?.id || studentCode || "",
                        studentEmail,
                        attendance: attendanceSummary.percentage,
                        track: tr,
                        overrides: eligibilityOverrides,
                      });
                      const prog = trackProgress.tracks[tr.id] || {
                        lastModuleIndex: 0,
                        completedModules: [],
                        lastOpenedAt: null,
                      };
                      const pct = tr.modules.length
                        ? Math.round(
                            (prog.completedModules.length / tr.modules.length) *
                              100,
                          )
                        : 0;
                      const currentModuleName =
                        tr.modules[prog.lastModuleIndex] || tr.modules[0];

                      return (
                        <div
                          key={tr.id}
                          className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${t.card}`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold truncate">
                                  {tr.title}
                                </h3>
                                <p className={`text-[11px] ${t.muted}`}>
                                  {tr.category}
                                  {prog.lastOpenedAt
                                    ? ` · Last opened ${formatTimestamp(prog.lastOpenedAt)}`
                                    : ""}
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                  elig.eligible
                                    ? "bg-emerald-500/15 text-emerald-400"
                                    : "bg-[#E5252A]/15 text-[#ff6b5a]"
                                }`}
                              >
                                {elig.eligible ? (
                                  "Eligible"
                                ) : (
                                  <>
                                    <Lock className="w-3 h-3" /> Locked
                                  </>
                                )}
                              </span>
                            </div>

                            <p className={`text-xs leading-relaxed ${t.muted}`}>
                              {tr.description}
                            </p>

                            {elig.eligible ? (
                              <>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[11px]">
                                    <span className={t.muted}>Progress</span>
                                    <span className="font-semibold">
                                      {prog.completedModules.length}/
                                      {tr.modules.length} ({pct}%)
                                    </span>
                                  </div>
                                  <div
                                    className={`w-full h-2 rounded-full overflow-hidden ${t.track}`}
                                  >
                                    <div
                                      className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>

                                <div
                                  className={`rounded-lg border p-2.5 max-h-48 overflow-y-auto space-y-1 ${t.subCard}`}
                                >
                                  {tr.modules.map((mod, idx) => {
                                    const done =
                                      prog.completedModules.includes(idx);
                                    const isCurrent =
                                      prog.lastModuleIndex === idx;
                                    return (
                                      <button
                                        key={mod}
                                        type="button"
                                        onClick={() =>
                                          handleToggleModuleComplete(tr, idx)
                                        }
                                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-[11px] cursor-pointer transition ${
                                          isCurrent
                                            ? "bg-[#E5252A]/10 text-[#ff6b5a] font-semibold"
                                            : "hover:bg-neutral-500/10"
                                        }`}
                                      >
                                        <span className="flex items-center gap-2 min-w-0">
                                          <span
                                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                              done
                                                ? "bg-emerald-500 border-emerald-500 text-white"
                                                : "border-neutral-600"
                                            }`}
                                          >
                                            {done && (
                                              <Check className="w-3 h-3" />
                                            )}
                                          </span>
                                          <span
                                            className={`truncate ${
                                              done
                                                ? "line-through opacity-70"
                                                : ""
                                            }`}
                                          >
                                            {idx + 1}. {mod}
                                          </span>
                                        </span>
                                        {isCurrent && !done && (
                                          <span className="text-[10px] shrink-0">
                                            Stopped here
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            ) : (
                              <div
                                className={`rounded-lg border p-3 text-xs space-y-1 border-[#E5252A]/35 bg-[#E5252A]/10`}
                              >
                                <p className="font-semibold text-[#ff6b5a] flex items-center gap-1.5">
                                  <Lock className="w-3.5 h-3.5" /> Not Yet
                                  Eligible
                                </p>
                                <p className={`text-[11px] ${t.muted}`}>
                                  {elig.reason}
                                </p>
                              </div>
                            )}
                          </div>

                          {elig.eligible && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenOrResumeTrack(
                                  tr,
                                  prog.lastModuleIndex,
                                )
                              }
                              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer transition"
                            >
                              <PlayCircle className="w-4 h-4" />
                              {prog.lastOpenedAt
                                ? `Resume: ${currentModuleName}`
                                : "Start Course"}
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </section>
                )}
              </div>
            );
          })()}

          {/* ELIGIBILITY, HIGHER ED & PLACEMENTS */}
          {activeModule === "eligibility" && (
            <StudentEligibilityModule
              studentId={record?.id || studentCode || "STU-3011"}
              attendance={record?.attendance ?? 0}
              test1={record?.test1 ?? 0}
              test3={record?.test3 ?? 0}
              assignments={record?.assignments ?? 0}
              batchName={record?.batch_name || batchName || "IT"}
              isDark={isDark}
            />
          )}

          {/* RECOMMENDATIONS */}
          {activeModule === "recommendations" && (
            <div className="space-y-5">
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className={`rounded-xl border p-4 ${t.card}`}>
                  <span className={`text-xs ${t.muted}`}>Weak Subjects</span>
                  <p className="text-2xl font-bold mt-2 text-[#E5252A]">
                    {weakCount}
                  </p>
                </div>
                <div className={`rounded-xl border p-4 ${t.card}`}>
                  <span className={`text-xs ${t.muted}`}>Needs Practice</span>
                  <p className="text-2xl font-bold mt-2 text-[#FF7A59]">
                    {practiceCount}
                  </p>
                </div>
                <div className={`rounded-xl border p-4 ${t.card}`}>
                  <span className={`text-xs ${t.muted}`}>Strong Subjects</span>
                  <p className="text-2xl font-bold mt-2 text-emerald-400">
                    {strongCount}
                  </p>
                </div>
                <div className={`rounded-xl border p-4 ${t.card}`}>
                  <span className={`text-xs ${t.muted}`}>Target Score</span>
                  <p className="text-2xl font-bold mt-2">
                    {rules.modMarksBelow}%+
                  </p>
                </div>
              </section>

              {weakestSubject && weakestSubject.status !== "Low" && (
                <section className="rounded-2xl border border-[#E5252A]/45 bg-gradient-to-br from-[#E5252A]/15 via-transparent to-[#FF7A59]/10 p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Target className="w-5 h-5 text-[#E5252A]" />
                      <h2 className="text-base font-bold">
                        Top Priority Subject: {weakestSubject.subject}
                      </h2>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#E5252A]/20 text-[#ff6b5a] text-[11px] font-semibold">
                      {weakestSubject.statusLabel}
                    </span>
                  </div>
                  <p className={`text-xs ${t.muted}`}>
                    Current score:{" "}
                    <span className="font-semibold text-[#E5252A]">
                      {weakestSubject.marks}%
                    </span>{" "}
                    · Faculty: {weakestSubject.faculty} ·{" "}
                    {weakestSubject.reason}
                  </p>
                  <div
                    className={`w-full h-2.5 rounded-full overflow-hidden ${t.track}`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E5252A] to-[#FF7A59] transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(0, weakestSubject.marks))}%`,
                      }}
                    />
                  </div>
                  <ul className="space-y-1.5 text-xs pt-1">
                    {weakestSubject.tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#E5252A] shrink-0" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">
                    Subject-Wise Analysis &amp; Recommendations (
                    {subjectRecommendations.length})
                  </h2>
                  <span className={`text-[11px] ${t.muted}`}>
                    Sorted from weakest to strongest
                  </span>
                </div>

                {subjectRecommendations.length === 0 ? (
                  <div
                    className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
                  >
                    No subject scores are available yet. Once your marks or exam
                    results are added, personalized study recommendations will
                    appear here.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {subjectRecommendations.map((item) => {
                      const barColor =
                        item.status === "High"
                          ? "bg-[#E5252A]"
                          : item.status === "Moderate"
                            ? "bg-[#FF7A59]"
                            : "bg-emerald-400";
                      const badgeStyle =
                        item.status === "High"
                          ? "bg-[#E5252A]/15 text-[#ff6b5a] border-[#E5252A]/40"
                          : item.status === "Moderate"
                            ? "bg-[#FF7A59]/15 text-[#ffb09c] border-[#FF7A59]/40"
                            : "bg-emerald-500/15 text-emerald-400 border-emerald-500/35";
                      return (
                        <div
                          key={item.subject}
                          className={`rounded-xl border p-5 space-y-3 ${t.card}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold truncate">
                                {item.subject}
                              </h3>
                              <p className={`text-[11px] ${t.muted}`}>
                                {item.faculty} · {item.source}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${badgeStyle}`}
                            >
                              {item.statusLabel}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className={t.muted}>Score / Marks</span>
                              <span className="font-bold">
                                {item.marks}%
                                {item.gapToTarget > 0
                                  ? ` (+${item.gapToTarget}% to target)`
                                  : ""}
                              </span>
                            </div>
                            <div
                              className={`w-full h-2 rounded-full overflow-hidden ${t.track}`}
                            >
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, item.marks))}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-3 text-[11px]">
                            {item.attendance !== null && (
                              <span className={t.muted}>
                                Attendance:{" "}
                                <span className="font-semibold">
                                  {item.attendance}%
                                </span>
                              </span>
                            )}
                            {item.assignments !== null &&
                              item.assignments > 0 && (
                                <span className={t.muted}>
                                  Homework:{" "}
                                  <span className="font-semibold">
                                    {item.assignments}%
                                  </span>
                                </span>
                              )}
                            {item.scoreDrop > 0 && (
                              <span className="text-[#ff6b5a] font-semibold">
                                Drop: -{item.scoreDrop} pts
                              </span>
                            )}
                          </div>

                          <div
                            className={`rounded-lg border p-3 space-y-1.5 text-xs ${t.subCard}`}
                          >
                            <p className="font-semibold text-[11px] flex items-center gap-1.5">
                              <Lightbulb className="w-3.5 h-3.5 text-[#FF7A59]" />
                              How to Improve
                            </p>
                            <ul className="space-y-1 text-[11px] leading-relaxed">
                              {item.tips.map((tip, idx) => (
                                <li
                                  key={idx}
                                  className={`flex items-start gap-1.5 ${t.muted}`}
                                >
                                  <span>•</span>
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className={`rounded-xl border p-5 space-y-3 ${t.card}`}>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <h2 className="text-sm font-semibold">
                    Your Weekly Action Plan
                  </h2>
                </div>
                <ul className="space-y-2 text-xs">
                  {weeklyActionPlan.map((step, i) => (
                    <li
                      key={i}
                      className={`p-3 rounded-lg border flex items-start gap-2.5 ${t.subCard}`}
                    >
                      <span className="w-5 h-5 rounded-full bg-[#E5252A]/15 text-[#ff6b5a] font-bold text-[10px] flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {/* ATTENDANCE & LECTURES */}
          {activeModule === "attendance" && (
            <div className="space-y-5">
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className={`rounded-xl border p-4 space-y-2 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>
                      Overall Attendance
                    </span>
                    <CalendarCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-2xl font-bold">
                    {attendanceSummary.percentage}%
                  </p>
                  <div
                    className={`h-1.5 w-full rounded-full overflow-hidden ${t.track}`}
                  >
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${attendanceSummary.percentage}%` }}
                    />
                  </div>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>
                      Lectures Attended
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-400">
                    {attendanceSummary.attended}
                  </p>
                  <p className={`text-[11px] ${t.muted}`}>
                    Includes {attendanceSummary.late} late check-in
                  </p>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>
                      Lectures Missed
                    </span>
                    <XCircle className="w-4 h-4 text-[#E5252A]" />
                  </div>
                  <p className="text-2xl font-bold text-[#E5252A]">
                    {attendanceSummary.absent}
                  </p>
                  <p className={`text-[11px] ${t.muted}`}>
                    Keep above {rules.modAttendanceBelow}% threshold
                  </p>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>Total Lectures</span>
                    <BookOpen className="w-4 h-4 text-[#FF7A59]" />
                  </div>
                  <p className="text-2xl font-bold">
                    {attendanceSummary.total}
                  </p>
                  <p className={`text-[11px] ${t.muted}`}>
                    Across {subjectBreakdown.length} active subjects
                  </p>
                </div>
              </section>

              <section
                className={`rounded-xl border overflow-x-auto ${t.card}`}
              >
                <div
                  className={`px-4 py-3.5 border-b ${t.theadBorder} flex items-center justify-between`}
                >
                  <div>
                    <h2 className="text-sm font-semibold">
                      Subject-Wise Attendance &amp; Faculty
                    </h2>
                    <p className={`text-[11px] ${t.muted}`}>
                      Semester standing per enrolled course
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#E5252A]/10 text-[#E5252A] text-[11px] font-semibold">
                    Batch {record?.batch_name || batchName || "IT"}
                  </span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${t.theadBorder} ${t.muted}`}>
                    <tr>
                      <th className="p-3.5">Subject</th>
                      <th className="p-3.5">Faculty Member</th>
                      <th className="p-3.5">Attended / Total</th>
                      <th className="p-3.5">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${t.divider}`}>
                    {subjectBreakdown.map((row) => (
                      <tr key={row.subject}>
                        <td className="p-3.5">
                          <div className="font-semibold">{row.subject}</div>
                          <div className={`text-[10px] ${t.muted}`}>
                            {row.code} · {row.room}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-neutral-800 border border-neutral-700 text-[10px] font-bold inline-flex items-center justify-center text-neutral-200">
                              {row.faculty
                                .replace(/^(Dr\.|Prof\.)\s*/i, "")
                                .slice(0, 2)
                                .toUpperCase()}
                            </span>
                            <span>{row.faculty}</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-medium">
                          {row.attended} / {row.total} lectures
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2.5 min-w-[120px]">
                            <div
                              className={`flex-1 h-1.5 rounded-full overflow-hidden ${t.track}`}
                            >
                              <div
                                className={`h-full rounded-full ${
                                  row.percentage < rules.highAttendanceBelow
                                    ? "bg-[#E5252A]"
                                    : row.percentage < rules.modAttendanceBelow
                                      ? "bg-[#FF7A59]"
                                      : "bg-emerald-400"
                                }`}
                                style={{ width: `${row.percentage}%` }}
                              />
                            </div>
                            <span
                              className={`font-bold w-9 text-right ${
                                row.percentage < rules.highAttendanceBelow
                                  ? "text-[#E5252A]"
                                  : row.percentage < rules.modAttendanceBelow
                                    ? "text-[#FF7A59]"
                                    : "text-emerald-400"
                              }`}
                            >
                              {row.percentage}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section
                className={`rounded-xl border overflow-x-auto ${t.card}`}
              >
                <div
                  className={`px-4 py-3.5 border-b ${t.theadBorder} flex flex-wrap items-center justify-between gap-2.5`}
                >
                  <div>
                    <h2 className="text-sm font-semibold">
                      Attended Lectures History
                    </h2>
                    <p className={`text-[11px] ${t.muted}`}>
                      Showing {filteredLectures.length} of {lectures.length}{" "}
                      recorded sessions
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedStatusFilter}
                      onChange={(e) =>
                        setSelectedStatusFilter(
                          e.target.value as
                            | "ALL"
                            | "Present"
                            | "Late"
                            | "Absent",
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs ${t.input}`}
                    >
                      <option value="ALL">All Status</option>
                      <option value="Present">Present</option>
                      <option value="Late">Late</option>
                      <option value="Absent">Absent</option>
                    </select>
                    <select
                      value={selectedSubjectFilter}
                      onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                      className={`px-3 py-1.5 rounded-lg border text-xs ${t.input}`}
                    >
                      <option value="ALL">All Subjects</option>
                      {subjectBreakdown.map((s) => (
                        <option key={s.subject} value={s.subject}>
                          {s.subject}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${t.theadBorder} ${t.muted}`}>
                    <tr>
                      <th className="p-3.5">Date &amp; Slot</th>
                      <th className="p-3.5">Subject</th>
                      <th className="p-3.5">Lecture / Topic</th>
                      <th className="p-3.5">Faculty Member</th>
                      <th className="p-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${t.divider}`}>
                    {filteredLectures.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className={`p-6 text-center ${t.muted}`}
                        >
                          No lectures match the selected filter.
                        </td>
                      </tr>
                    ) : (
                      filteredLectures.map((lec) => (
                        <tr key={lec.id}>
                          <td className="p-3.5 whitespace-nowrap">
                            <div className="font-medium">
                              {new Date(lec.lecture_date).toLocaleDateString(
                                undefined,
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                },
                              )}
                            </div>
                            <div className={`text-[10px] ${t.muted}`}>
                              {lec.time_slot}
                            </div>
                          </td>
                          <td className="p-3.5 font-semibold">{lec.subject}</td>
                          <td className="p-3.5">
                            <div>{lec.lecture_title}</div>
                            <div className={`text-[10px] ${t.muted}`}>
                              {lec.room}
                            </div>
                          </td>
                          <td className="p-3.5">{lec.faculty_name}</td>
                          <td className="p-3.5">
                            {lec.status === "Present" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold">
                                <CheckCircle2 className="w-3 h-3" />
                                Present
                              </span>
                            ) : lec.status === "Late" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-semibold">
                                <Clock className="w-3 h-3" />
                                Late
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5252A]/15 text-[#E5252A] text-[11px] font-semibold">
                                <XCircle className="w-3 h-3" />
                                Absent
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {/* EXAM RESULTS (PREMIUM SIS GRADEBOOK) */}
          {activeModule === "exams" && (
            <div className="space-y-5">
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>Average Score</span>
                    <TrendingUp className="w-4 h-4 text-[#E5252A]" />
                  </div>
                  <p className="text-2xl font-bold">{examStats.avg}%</p>
                  <p className={`text-[11px] ${t.muted}`}>
                    Across {displayExams.length} assessments
                  </p>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>Estimated SGPA</span>
                    <GraduationCap className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-400">
                    {examStats.cgpa}
                  </p>
                  <p className={`text-[11px] ${t.muted}`}>Scale of 10.00</p>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>Highest Score</span>
                    <Award className="w-4 h-4 text-amber-400" />
                  </div>
                  <p className="text-2xl font-bold text-amber-400">
                    {examStats.highest}%
                  </p>
                  <p className={`text-[11px] ${t.muted}`}>
                    Best term performance
                  </p>
                </div>

                <div className={`rounded-xl border p-4 space-y-1.5 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${t.muted}`}>Cleared Exams</span>
                    <FileCheck2 className="w-4 h-4 text-sky-400" />
                  </div>
                  <p className="text-2xl font-bold">
                    {examStats.passed} / {displayExams.length}
                  </p>
                  <p className={`text-[11px] ${t.muted}`}>
                    Academic standing: Good
                  </p>
                </div>
              </section>

              <section
                className={`rounded-xl border overflow-x-auto ${t.card}`}
              >
                <div
                  className={`px-4 py-3.5 border-b ${t.theadBorder} flex items-center justify-between`}
                >
                  <div>
                    <h2 className="text-sm font-semibold">
                      Official Academic Gradebook
                    </h2>
                    <p className={`text-[11px] ${t.muted}`}>
                      Internal assessments, practicals, and unit tests
                    </p>
                  </div>
                  <span className={`text-[11px] ${t.muted}`}>
                    ID: {record?.id || studentCode || "STU-3011"}
                  </span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${t.theadBorder} ${t.muted}`}>
                    <tr>
                      <th className="p-3.5">Assessment</th>
                      <th className="p-3.5">Subject</th>
                      <th className="p-3.5">Score</th>
                      <th className="p-3.5">Grade</th>
                      <th className="p-3.5">Standing</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${t.divider}`}>
                    {displayExams.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className={`p-6 text-center ${t.muted}`}
                        >
                          No exam results recorded yet.
                        </td>
                      </tr>
                    ) : (
                      displayExams.map((ex) => {
                        const gradeInfo = getGradeInfo(ex.marks);
                        return (
                          <tr key={ex.id}>
                            <td className="p-3.5">
                              <div className="font-semibold">
                                {ex.exam_name}
                              </div>
                              {ex.exam_date && (
                                <div className={`text-[10px] ${t.muted}`}>
                                  {new Date(ex.exam_date).toLocaleDateString(
                                    undefined,
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    },
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="p-3.5 font-medium">{ex.subject}</td>
                            <td className="p-3.5">
                              <div className="flex items-center gap-2.5 min-w-[130px]">
                                <div
                                  className={`flex-1 h-1.5 rounded-full overflow-hidden ${t.track}`}
                                >
                                  <div
                                    className="h-full rounded-full bg-[#E5252A]"
                                    style={{ width: `${ex.marks}%` }}
                                  />
                                </div>
                                <span className="font-bold">
                                  {ex.marks}/{ex.max_marks || 100}
                                </span>
                              </div>
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${gradeInfo.color}`}
                              >
                                {gradeInfo.grade}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <span className={`text-xs ${t.muted}`}>
                                {gradeInfo.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {/* MENTORING NOTES (PREMIUM SIS ADVISOR FEED) */}
          {activeModule === "notes" && (
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${t.card}`}
              >
                <div>
                  <h2 className="text-sm font-semibold">
                    Faculty Mentoring &amp; Academic Feedback
                  </h2>
                  <p className={`text-[11px] ${t.muted}`}>
                    Direct remarks from your assigned mentors and subject
                    coordinators
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold">
                  {displayNotes.length} Active Notes
                </span>
              </div>

              {displayNotes.length === 0 ? (
                <div
                  className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
                >
                  No mentoring notes have been shared with you yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {displayNotes.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-4 space-y-3 ${t.card}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#E5252A]/15 border border-[#E5252A]/30 text-[#E5252A] flex items-center justify-center text-xs font-bold shrink-0">
                            {n.author
                              .replace(/^(Dr\.|Prof\.)\s*/i, "")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <div className="text-xs font-bold">{n.author}</div>
                            <div className={`text-[10px] ${t.muted}`}>
                              {n.role || "Faculty Mentor"}
                              {n.subject ? ` · ${n.subject}` : ""}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] ${t.muted}`}
                        >
                          <Calendar className="w-3 h-3" />
                          {new Date(n.created_at).toLocaleDateString(
                            undefined,
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed pl-10">{n.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MY SUBJECTS (PREMIUM SIS COURSE CATALOG) */}
          {activeModule === "subjects" && (
            <div className="space-y-4">
              <div
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${t.card}`}
              >
                <div>
                  <h2 className="text-sm font-semibold">
                    Enrolled Courses &amp; Faculty Directory
                  </h2>
                  <p className={`text-[11px] ${t.muted}`}>
                    Batch {record?.batch_name || batchName || "IT"} ·{" "}
                    {subjectBreakdown.reduce((s, x) => s + x.credits, 0)} Total
                    Credits
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-[#E5252A]/15 text-[#E5252A] text-[11px] font-semibold">
                  {subjectBreakdown.length} Courses Active
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjectBreakdown.map((sub) => (
                  <div
                    key={sub.subject}
                    className={`rounded-xl border p-5 flex flex-col justify-between space-y-4 ${t.card}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded bg-[#E5252A]/15 text-[#E5252A] text-[10px] font-bold">
                            {sub.code}
                          </span>
                          <h3 className="text-sm font-bold mt-1.5">
                            {sub.subject}
                          </h3>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${t.subCard} ${t.muted}`}
                        >
                          {sub.credits} Credits
                        </span>
                      </div>

                      <div
                        className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${t.subCard}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center text-[11px] font-bold shrink-0">
                            {sub.faculty
                              .replace(/^(Dr\.|Prof\.)\s*/i, "")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">
                              {sub.faculty}
                            </p>
                            <p
                              className={`text-[10px] flex items-center gap-1 ${t.muted}`}
                            >
                              <MapPin className="w-3 h-3" />
                              {sub.room} · Batch {sub.batch}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={t.muted}>
                            Attendance ({sub.attended}/{sub.total} lectures)
                          </span>
                          <span
                            className={`font-bold ${
                              sub.percentage < rules.highAttendanceBelow
                                ? "text-[#E5252A]"
                                : sub.percentage < rules.modAttendanceBelow
                                  ? "text-[#FF7A59]"
                                  : "text-emerald-400"
                            }`}
                          >
                            {sub.percentage}%
                          </span>
                        </div>
                        <div
                          className={`h-1.5 w-full rounded-full overflow-hidden ${t.track}`}
                        >
                          <div
                            className={`h-full rounded-full ${
                              sub.percentage < rules.highAttendanceBelow
                                ? "bg-[#E5252A]"
                                : sub.percentage < rules.modAttendanceBelow
                                  ? "bg-[#FF7A59]"
                                  : "bg-emerald-400"
                            }`}
                            style={{ width: `${sub.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubjectFilter(sub.subject);
                        setSelectedStatusFilter("ALL");
                        setActiveModule("attendance");
                      }}
                      className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${t.btnGhost}`}
                    >
                      <span>View Attended Lectures</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      <nav
        aria-label="Mobile navigation"
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t grid grid-cols-5 ${t.side}`}
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveModule(item.key)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer ${
                active ? "text-[#E5252A]" : t.muted
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-3 h-0.5 rounded-b-full bg-[#E5252A]" />
              )}
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
