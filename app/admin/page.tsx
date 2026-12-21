"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  getCurrentSessionUser,
  signOutUser,
  ROLE_ROUTES,
} from "@/lib/authService";
import { hideGlobalLoader } from "../components/GlobalLoader";
import StudentProfileModal from "../components/StudentProfileModal";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  FileSpreadsheet,
  CalendarCheck,
  Award,
  Layers,
  BookMarked,
  BarChart3,
  Shield,
  History,
  DatabaseBackup,
  Settings,
  LogOut,
  Sun,
  Moon,
  Download,
  Trash2,
  ArrowUpRight,
  ShieldAlert,
  TrendingDown,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Bell,
  FileDown,
  Eye,
  RotateCcw,
  CloudUpload,
} from "lucide-react";

type ModuleKey =
  | "overview"
  | "students"
  | "teachers"
  | "records"
  | "attendance"
  | "exams"
  | "academics"
  | "subjects"
  | "reports"
  | "users"
  | "audit"
  | "backup"
  | "settings";

interface ProfileRow {
  id: string;
  email: string;
  role: string;
  full_name: string | null;
  batch_name: string | null;
  student_code: string | null;
}

interface BatchRow {
  id: string;
  name: string;
}

interface SubjectRow {
  id: string;
  name: string;
  batch_name: string;
  faculty_email: string;
  faculty_name: string;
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

interface ExamRow {
  id: string;
  student_id: string;
  subject: string;
  exam_name: string;
  marks: number;
}

interface AuditRow {
  id: string;
  actor_email: string;
  action: string;
  target: string;
  created_at: string;
}

interface MentoringNoteRow {
  id: string;
  student_id: string;
  author: string;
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

const STRIDE_LOGO_URL =
  "https://www.image2url.com/r2/default/images/1797866749924-3fac2003-f19b-4fb4-bbb7-11cb3458ed14.png";

const DEFAULT_RULES: RuleConfig = {
  highAttendanceBelow: 65,
  highMarksBelow: 50,
  highAssignmentsBelow: 60,
  modAttendanceBelow: 75,
  modMarksBelow: 65,
  modAssignmentsBelow: 75,
  dropAlertPoints: 10,
};

const DEMO_EMAILS = new Set([
  "tejas@zentech.in",
  "parth@zentech.in",
  "faculty@zentech.in",
  "aditya@zentech.in",
  "student@zentech.in",
]);

const NAV_GROUPS: {
  title: string;
  items: { key: ModuleKey; label: string; icon: React.ElementType }[];
}[] = [
  {
    title: "Main",
    items: [
      { key: "overview", label: "Dashboard", icon: LayoutDashboard },
      { key: "records", label: "Academic Records", icon: FileSpreadsheet },
      { key: "settings", label: "Simple Rules", icon: Settings },
    ],
  },
  {
    title: "People & Academics",
    items: [
      { key: "students", label: "Student Management", icon: Users },
      { key: "teachers", label: "Teacher Management", icon: GraduationCap },
      { key: "attendance", label: "Attendance", icon: CalendarCheck },
      { key: "exams", label: "Examination & Results", icon: Award },
      { key: "academics", label: "Departments & Courses", icon: Layers },
      { key: "subjects", label: "Subject Management", icon: BookMarked },
      { key: "reports", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "System",
    items: [
      { key: "users", label: "User & Role Management", icon: Shield },
      { key: "audit", label: "Audit Logs", icon: History },
      { key: "backup", label: "Backup & Recovery", icon: DatabaseBackup },
    ],
  },
];

const MOBILE_NAV: { key: ModuleKey; label: string; icon: React.ElementType }[] =
  [
    { key: "overview", label: "Home", icon: LayoutDashboard },
    { key: "students", label: "Students", icon: Users },
    { key: "subjects", label: "Subjects", icon: BookMarked },
    { key: "reports", label: "Reports", icon: BarChart3 },
  ];

const GHOST_SUBJECTS = ["Subject A", "Subject B", "Subject C", "Subject D"];

function StrideBrandLogo({ collapsed }: { collapsed: boolean }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link href="/" className="flex items-center gap-2.5 min-w-0">
      {!imgFailed ? (
        <img
          src={STRIDE_LOGO_URL}
          alt="STRIDE logo"
          onError={() => setImgFailed(true)}
          className={
            collapsed
              ? "h-8 w-8 rounded-lg object-contain shrink-0"
              : "h-9 w-auto max-w-[148px] rounded-lg object-contain shrink-0"
          }
        />
      ) : (
        <div className="w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_0_16px_rgba(229,37,42,0.45)]">
          S
        </div>
      )}
    </Link>
  );
}

function parseCsvRows(text: string): Record<string, string>[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(",").map((c) => c.trim());
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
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

  const mentoringAction = high
    ? "Schedule 1-on-1 faculty mentoring within 48 hours and assign a 2-week recovery plan."
    : mod
      ? "Pair with a peer study group and monitor attendance before the next test."
      : "Maintain current study pace; no extra intervention required.";

  return { ...s, priority, isDeclining: drop, reason, mentoringAction };
}

function WatermelonTrendChart({
  gridStroke,
  isDark,
  attCurve,
  marksCurve,
  areaFill,
  animKey,
  hasData,
}: {
  gridStroke: string;
  isDark: boolean;
  attCurve: string;
  marksCurve: string;
  areaFill: string;
  animKey: number;
  hasData: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(215);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.max(300, Math.round(entries[0]?.contentRect.width || 640));
      setHeight(Math.max(180, Math.min(250, Math.round(w * 0.33))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setFilled(false);
    const t = setTimeout(() => setFilled(true), 60);
    return () => clearTimeout(t);
  }, [animKey, height]);

  const clipId = `wm-clip-${animKey}`;
  const gradId = `wm-grad-${animKey}`;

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
                transition: "width 1100ms cubic-bezier(0.22, 1, 0.36, 1)",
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

        {!hasData && (
          <line
            x1="55"
            y1="184"
            x2="620"
            y2="184"
            stroke="#E5252A"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="5 5"
          />
        )}

        {hasData && (
          <g clipPath={`url(#${clipId})`}>
            <path d={areaFill} fill={`url(#${gradId})`} />
            <path
              d={marksCurve}
              fill="none"
              stroke="#FF7A59"
              strokeWidth="2.2"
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
        )}

        {["Test 1", "Test 2", "Test 3", "Test 4"].map((wk, idx) => (
          <text
            key={wk}
            x={115 + idx * 155}
            y="210"
            fontSize="10"
            fill={isDark ? "#71717A" : "#9CA3AF"}
            textAnchor="middle"
          >
            {wk}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function AdminSuitePage() {
  const router = useRouter();
  const seedStudentsRef = useRef<HTMLInputElement | null>(null);
  const seedFacultyRef = useRef<HTMLInputElement | null>(null);

  const [authorized, setAuthorized] = useState(false);
  const [adminName, setAdminName] = useState("Tejas");
  const [adminEmail, setAdminEmail] = useState("tejas@zentech.in");
  const [isDark, setIsDark] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleKey>("overview");
  const [toast, setToast] = useState<string | null>(null);
  const [chartAnimKey, setChartAnimKey] = useState(1);
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [stagedStudents, setStagedStudents] = useState<
    Record<string, string>[]
  >([]);
  const [stagedFaculty, setStagedFaculty] = useState<Record<string, string>[]>(
    [],
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  );
  const [notesByStudent, setNotesByStudent] = useState<
    Record<string, MentoringNoteRow[]>
  >({});

  const [studentNameSearch, setStudentNameSearch] = useState("");
  const [studentBatchFilter, setStudentBatchFilter] = useState("ALL");
  const [studentSubjectFilter, setStudentSubjectFilter] = useState("ALL");

  const [attBatchFilter, setAttBatchFilter] = useState("ALL");
  const [attSubjectFilter, setAttSubjectFilter] = useState("ALL");
  const [attSearch, setAttSearch] = useState("");

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [rules, setRules] = useState<RuleConfig>(DEFAULT_RULES);

  const [accRole, setAccRole] = useState<"faculty" | "student">("student");
  const [accName, setAccName] = useState("");
  const [accEmail, setAccEmail] = useState("");
  const [accPassword, setAccPassword] = useState("");
  const [accBatch, setAccBatch] = useState("");
  const [accCode, setAccCode] = useState("");

  const [recLookup, setRecLookup] = useState("");
  const [recStudentId, setRecStudentId] = useState("");
  const [recStudentName, setRecStudentName] = useState("");
  const [recBatch, setRecBatch] = useState("");
  const [recSubject, setRecSubject] = useState("");
  const [recAtt, setRecAtt] = useState("0");
  const [recT1, setRecT1] = useState("0");
  const [recT2, setRecT2] = useState("0");
  const [recT3, setRecT3] = useState("0");
  const [recAssign, setRecAssign] = useState("0");

  const [attStudentId, setAttStudentId] = useState("");
  const [attPresent, setAttPresent] = useState(true);

  const [examStudentId, setExamStudentId] = useState("");
  const [examSubjectName, setExamSubjectName] = useState("");
  const [examMarks, setExamMarks] = useState("");

  const [batchInput, setBatchInput] = useState("");
  const [subName, setSubName] = useState("");
  const [subBatch, setSubBatch] = useState("");
  const [subFaculty, setSubFaculty] = useState("");

  const [roleTargetId, setRoleTargetId] = useState("");
  const [roleTargetValue, setRoleTargetValue] = useState<
    "admin" | "faculty" | "student"
  >("faculty");
  const [auditAction, setAuditAction] = useState("MANUAL_NOTE");
  const [auditTarget, setAuditTarget] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const logAudit = async (action: string, target: string) => {
    const { error } = await supabase.from("audit_logs").insert({
      actor_email: adminEmail,
      action,
      target,
    });
    if (error) console.error("Audit log insert failed:", error);
  };

  const loadAll = async () => {
    const [p, b, s, st, ex, au, notes, r] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("batches").select("*").order("name"),
      supabase
        .from("subjects")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("students")
        .select("*")
        .order("updated_at", { ascending: false }),
      supabase
        .from("exam_results")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("mentoring_notes")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("rule_configs").select("*").eq("id", 1).maybeSingle(),
    ]);

    const errors = [
      p.error && `profiles: ${p.error.message}`,
      b.error && `batches: ${b.error.message}`,
      s.error && `subjects: ${s.error.message}`,
      st.error && `students: ${st.error.message}`,
      au.error && `audit_logs: ${au.error.message}`,
    ].filter(Boolean);

    if (errors.length > 0) notify(errors[0] as string);

    if (p.data) setProfiles(p.data as ProfileRow[]);
    if (b.data) setBatches(b.data as BatchRow[]);
    if (s.data) setSubjects(s.data as SubjectRow[]);
    if (st.data) setStudents(st.data as StudentRow[]);
    if (ex.data) setExams(ex.data as ExamRow[]);
    if (au.data) setAuditLogs(au.data as AuditRow[]);
    if (notes.data) {
      const grouped: Record<string, MentoringNoteRow[]> = {};
      for (const n of notes.data as MentoringNoteRow[]) {
        if (!grouped[n.student_id]) grouped[n.student_id] = [];
        grouped[n.student_id].push(n);
      }
      setNotesByStudent(grouped);
    }
    if (r.data) {
      setRules({
        highAttendanceBelow: Number(r.data.high_attendance_below),
        highMarksBelow: Number(r.data.high_marks_below),
        highAssignmentsBelow: Number(r.data.high_assignments_below),
        modAttendanceBelow: Number(r.data.mod_attendance_below),
        modMarksBelow: Number(r.data.mod_marks_below),
        modAssignmentsBelow: Number(r.data.mod_assignments_below),
        dropAlertPoints: Number(r.data.drop_alert_points),
      });
    }
  };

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
      if (current.role !== "admin") {
        hideGlobalLoader();
        router.replace(ROLE_ROUTES[current.role]);
        return;
      }
      const email = current.user.email ?? "tejas@zentech.in";
      setAdminEmail(email);
      setAdminName(
        email.toLowerCase() === "tejas@zentech.in" ? "Tejas" : current.fullName,
      );
      setAuthorized(true);
      hideGlobalLoader();
    }
    verify();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!authorized) return;
    loadAll();

    const channel = supabase
      .channel("stride-admin-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "batches" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subjects" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mentoring_notes" },
        () => loadAll(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "audit_logs" },
        () => loadAll(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authorized]);

  useEffect(() => {
    if (activeModule === "teachers") setAccRole("faculty");
    if (activeModule === "students") setAccRole("student");
  }, [activeModule]);

  const realProfiles = useMemo(
    () => profiles.filter((p) => !DEMO_EMAILS.has(p.email.toLowerCase())),
    [profiles],
  );
  const teachers = useMemo(
    () => realProfiles.filter((p) => p.role === "faculty"),
    [realProfiles],
  );
  const studentAccounts = useMemo(
    () => realProfiles.filter((p) => p.role === "student"),
    [realProfiles],
  );

  const profileByEmail = useMemo(() => {
    const map = new Map<string, ProfileRow>();
    for (const p of profiles) map.set(p.email.toLowerCase(), p);
    return map;
  }, [profiles]);

  const profileByCode = useMemo(() => {
    const map = new Map<string, ProfileRow>();
    for (const p of profiles) {
      if (p.student_code) map.set(p.student_code.trim().toUpperCase(), p);
    }
    return map;
  }, [profiles]);

  const resolveStudentName = (s: StudentRow) => {
    const prof =
      (s.student_email && profileByEmail.get(s.student_email.toLowerCase())) ||
      profileByCode.get(s.id.trim().toUpperCase());
    if (prof?.full_name?.trim()) return prof.full_name.trim();
    if (s.student_email) return s.student_email.split("@")[0];
    return s.id;
  };

  const subjectNamesList = useMemo(() => {
    const set = new Set<string>();
    for (const sub of subjects) set.add(sub.name);
    for (const st of students) if (st.subject) set.add(st.subject);
    return Array.from(set).sort();
  }, [subjects, students]);

  const filteredStudentAccounts = useMemo(() => {
    const q = studentNameSearch.trim().toLowerCase();
    return studentAccounts.filter((p) => {
      const matchesName =
        !q ||
        (p.full_name || "").toLowerCase().includes(q) ||
        (p.student_code || "").toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q);
      const matchesBatch =
        studentBatchFilter === "ALL" ||
        (p.batch_name || "") === studentBatchFilter;
      if (!matchesName || !matchesBatch) return false;
      if (studentSubjectFilter === "ALL") return true;
      const stuRecord = students.find(
        (s) =>
          s.id.toUpperCase() === (p.student_code || "").toUpperCase() ||
          (s.student_email || "").toLowerCase() === p.email.toLowerCase(),
      );
      if (stuRecord) return stuRecord.subject === studentSubjectFilter;
      return subjects.some(
        (sub) =>
          sub.name === studentSubjectFilter &&
          sub.batch_name === (p.batch_name || ""),
      );
    });
  }, [
    studentAccounts,
    studentNameSearch,
    studentBatchFilter,
    studentSubjectFilter,
    students,
    subjects,
  ]);

  const analyzedStudents = useMemo(
    () => students.map((s) => classifyStudent(s, rules)),
    [students, rules],
  );
  const selectedStudent = useMemo(
    () => analyzedStudents.find((s) => s.id === selectedStudentId) ?? null,
    [analyzedStudents, selectedStudentId],
  );

  const filteredAttendanceStudents = useMemo(() => {
    const q = attSearch.trim().toLowerCase();
    return analyzedStudents.filter((s) => {
      const bOk = attBatchFilter === "ALL" || s.batch_name === attBatchFilter;
      const sOk = attSubjectFilter === "ALL" || s.subject === attSubjectFilter;
      const name = resolveStudentName(s).toLowerCase();
      const qOk =
        !q ||
        name.includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.batch_name.toLowerCase().includes(q);
      return bOk && sOk && qOk;
    });
  }, [
    analyzedStudents,
    attBatchFilter,
    attSubjectFilter,
    attSearch,
    profileByEmail,
    profileByCode,
  ]);

  const stats = useMemo(() => {
    const total = analyzedStudents.length;
    const high = analyzedStudents.filter((s) => s.priority === "High").length;
    const moderate = analyzedStudents.filter(
      (s) => s.priority === "Moderate",
    ).length;
    const low = analyzedStudents.filter((s) => s.priority === "Low").length;
    const declining = analyzedStudents.filter((s) => s.isDeclining).length;
    const avgAtt = total
      ? Math.round(
          analyzedStudents.reduce((a, s) => a + s.attendance, 0) / total,
        )
      : 0;
    const avgMarks = total
      ? Math.round(analyzedStudents.reduce((a, s) => a + s.test3, 0) / total)
      : 0;
    return { total, high, moderate, low, declining, avgAtt, avgMarks };
  }, [analyzedStudents]);

  const subjectCards = useMemo(() => {
    const names = Array.from(new Set(students.map((s) => s.subject)));
    if (names.length === 0) {
      return GHOST_SUBJECTS.map((subject) => ({
        subject,
        count: 0,
        high: 0,
        avgAttendance: 0,
        avgMarks: 0,
      }));
    }
    return names.map((subject) => {
      const rows = analyzedStudents.filter((s) => s.subject === subject);
      return {
        subject,
        count: rows.length,
        high: rows.filter((r) => r.priority === "High").length,
        avgAttendance: Math.round(
          rows.reduce((a, r) => a + r.attendance, 0) / rows.length,
        ),
        avgMarks: Math.round(
          rows.reduce((a, r) => a + r.test3, 0) / rows.length,
        ),
      };
    });
  }, [students, analyzedStudents]);

  const trendPaths = useMemo(() => {
    const toY = (pct: number) =>
      Math.max(24, Math.min(184, 184 - (pct / 100) * 160));
    const ptsAtt = [
      subjectCards[0]?.avgAttendance ?? 0,
      subjectCards[1]?.avgAttendance ?? 0,
      subjectCards[2]?.avgAttendance ?? 0,
      stats.avgAtt,
    ].map(toY);
    const ptsMarks = [
      subjectCards[0]?.avgMarks ?? 0,
      subjectCards[1]?.avgMarks ?? 0,
      subjectCards[2]?.avgMarks ?? 0,
      stats.avgMarks,
    ].map(toY);
    const xs = [55, 225, 425, 620];
    const attCurve = `M ${xs[0]} ${ptsAtt[0]} C 140 ${ptsAtt[0] - 12}, 155 ${ptsAtt[1] + 10}, ${xs[1]} ${ptsAtt[1]} C 315 ${ptsAtt[1] - 18}, 345 ${ptsAtt[2] + 14}, ${xs[2]} ${ptsAtt[2]} C 510 ${ptsAtt[2] - 20}, 565 ${ptsAtt[3] + 8}, ${xs[3]} ${ptsAtt[3]}`;
    const marksCurve = `M ${xs[0]} ${ptsMarks[0]} C 145 ${ptsMarks[0] + 6}, 160 ${ptsMarks[1] - 8}, ${xs[1]} ${ptsMarks[1]} C 320 ${ptsMarks[1] + 10}, 355 ${ptsMarks[2] - 12}, ${xs[2]} ${ptsMarks[2]} C 520 ${ptsMarks[2] + 6}, 570 ${ptsMarks[3] - 4}, ${xs[3]} ${ptsMarks[3]}`;
    const areaFill = `${attCurve} L ${xs[3]} 184 L ${xs[0]} 184 Z`;
    return { attCurve, marksCurve, areaFill };
  }, [subjectCards, stats.avgAtt, stats.avgMarks]);

  const donutSegments = useMemo(() => {
    const C = 339.29;
    const total = Math.max(1, stats.total);
    const items = [
      { label: "Needs Help Now (High)", count: stats.high, color: "#E5252A" },
      {
        label: "Watch Closely (Moderate)",
        count: stats.moderate,
        color: "#FF7A59",
      },
      { label: "Doing Fine (Low)", count: stats.low, color: "#10B981" },
    ];
    let offset = 0;
    return items.map((item) => {
      const pct = stats.total ? Math.round((item.count / total) * 100) : 0;
      const rawLen = stats.total ? (item.count / total) * C : 0;
      const gap = item.count > 0 ? 6 : 0;
      const dashLen = Math.max(0, rawLen - gap);
      const seg = { ...item, pct, dashLen, offset };
      offset += rawLen;
      return seg;
    });
  }, [stats]);

  const loadStudentIntoRecordForm = (studentId: string) => {
    const cleanId = studentId.trim().toUpperCase();
    setRecStudentId(cleanId);
    const row = students.find((s) => s.id.toUpperCase() === cleanId);
    if (!row) return;
    setRecBatch(row.batch_name || "");
    setRecSubject(row.subject || "");
    setRecAtt(String(row.attendance));
    setRecT1(String(row.test1));
    setRecT2(String(row.test2));
    setRecT3(String(row.test3));
    setRecAssign(String(row.assignments));
    const prof =
      (row.student_email &&
        profileByEmail.get(row.student_email.toLowerCase())) ||
      profileByCode.get(cleanId);
    if (prof?.full_name) setRecStudentName(prof.full_name);
  };

  const deleteStudentRecord = async (
    studentId: string,
    email?: string | null,
  ) => {
    const { error: sErr } = await supabase
      .from("students")
      .delete()
      .eq("id", studentId);
    if (sErr) return notify(sErr.message);
    if (email) {
      await supabase.from("profiles").delete().eq("email", email.toLowerCase());
    }
    if (selectedStudentId === studentId) setSelectedStudentId(null);
    await logAudit("DELETE_STUDENT", studentId);
    notify(`Deleted ${studentId}`);
    await loadAll();
  };

  const deleteProfileAccount = async (profile: ProfileRow) => {
    if (profile.student_code) {
      await supabase
        .from("students")
        .delete()
        .eq("id", profile.student_code.toUpperCase());
    }
    const { error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", profile.id);
    if (error) return notify(error.message);
    await logAudit("DELETE_ACCOUNT", profile.email);
    notify(`Removed ${profile.email}`);
    await loadAll();
  };

  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const cleanEmail = accEmail.trim().toLowerCase();
      const code = accCode.trim().toUpperCase();
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password: accPassword,
          fullName: accName.trim(),
          role: accRole,
          batchName: accRole === "student" ? accBatch : undefined,
          studentCode: accRole === "student" ? code : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) return notify(json.error || "Failed to create account");

      if (accRole === "student" && code) {
        await supabase.from("students").upsert(
          {
            id: code,
            subject: subjects[0]?.name || "General",
            batch_name: accBatch || "General",
            student_email: cleanEmail,
            attendance: 0,
            test1: 0,
            test2: 0,
            test3: 0,
            assignments: 0,
            status: "Unassigned",
          },
          { onConflict: "id" },
        );
      }

      await logAudit("CREATE_USER", `${accRole}:${cleanEmail}`);
      setAccName("");
      setAccEmail("");
      setAccPassword("");
      setAccBatch("");
      setAccCode("");
      notify("Account created");
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  };

  const updateUserRole = async (id: string, email: string, role: string) => {
    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", id);
    if (error) return notify(error.message);
    await logAudit("UPDATE_ROLE", `${email} -> ${role}`);
    notify("Role updated");
    await loadAll();
  };

  const runSeedImport = async () => {
    if (stagedStudents.length === 0 && stagedFaculty.length === 0) {
      return notify("Select a student or faculty seed CSV first.");
    }
    setSeeding(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    try {
      const { data: refreshed, error: refreshErr } =
        await supabase.auth.refreshSession();
      const token = refreshed.session?.access_token;
      if (refreshErr || !token) {
        return notify("Session expired — please sign out and log in again.");
      }

      const res = await fetch("/api/admin/seed-import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          students: stagedStudents,
          faculty: stagedFaculty,
        }),
        signal: controller.signal,
      });

      const text = await res.text();
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(text);
      } catch {
        return notify(`Server error (${res.status}): ${text.slice(0, 120)}`);
      }

      if (!res.ok) {
        return notify(
          String(json.error || `Seed import failed (${res.status})`),
        );
      }

      setStagedStudents([]);
      setStagedFaculty([]);
      const errs = Array.isArray(json.errors) ? json.errors : [];
      notify(
        `Seeded ${json.facultyProvisioned ?? 0} faculty, ${json.studentsProvisioned ?? 0} students, ${json.subjectsAdded ?? 0} subjects${errs.length ? ` (${errs.length} warnings)` : ""}`,
      );
      await loadAll();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        notify("Seed import timed out after 45s — try smaller CSV chunks.");
      } else {
        notify(err instanceof Error ? err.message : "Seed import failed");
      }
    } finally {
      clearTimeout(timer);
      setSeeding(false);
    }
  };

  const factoryResetData = async () => {
    const demoList = Array.from(DEMO_EMAILS);
    await supabase
      .from("attendance_logs")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase
      .from("exam_results")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase
      .from("mentoring_notes")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase.from("students").delete().neq("id", "");
    await supabase
      .from("subjects")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase
      .from("batches")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    for (const p of profiles) {
      if (!demoList.includes(p.email.toLowerCase())) {
        await supabase.from("profiles").delete().eq("id", p.id);
      }
    }

    await supabase.from("rule_configs").upsert(
      {
        id: 1,
        high_attendance_below: DEFAULT_RULES.highAttendanceBelow,
        high_marks_below: DEFAULT_RULES.highMarksBelow,
        high_assignments_below: DEFAULT_RULES.highAssignmentsBelow,
        mod_attendance_below: DEFAULT_RULES.modAttendanceBelow,
        mod_marks_below: DEFAULT_RULES.modMarksBelow,
        mod_assignments_below: DEFAULT_RULES.modAssignmentsBelow,
        drop_alert_points: DEFAULT_RULES.dropAlertPoints,
      },
      { onConflict: "id" },
    );

    await logAudit("FACTORY_RESET", "preserved_demo_accounts");
    notify("Factory reset complete (demo accounts preserved)");
    await loadAll();
  };

  const downloadSampleCsv = () => {
    const csv =
      "student_id,student_name,email,default_password,batch_name,subject,attendance,test1,test2,test3,assignments\nIT-001-SG,Sonal Gupta,sonal.gupta@zentech.in,Student@121,IT,Data Structures,92,84,86,88,90\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stride-students-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportReportCsv = () => {
    const header =
      "Student_ID,Name,Batch,Subject,Attendance,T1,T2,T3,Homework,Priority,Reason";
    const rows = analyzedStudents.map((s) =>
      [
        s.id,
        `"${resolveStudentName(s)}"`,
        `"${s.batch_name}"`,
        `"${s.subject}"`,
        s.attendance,
        s.test1,
        s.test2,
        s.test3,
        s.assignments,
        `"${s.priority}"`,
        `"${s.reason}"`,
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stride-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("CSV report downloaded");
  };

  const exportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profiles,
      batches,
      subjects,
      students,
      exams,
      rules,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stride-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("JSON backup downloaded");
  };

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
  };

  const filteredStudents = analyzedStudents.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const name = resolveStudentName(s).toLowerCase();
    return (
      name.includes(q) ||
      s.id.toLowerCase().includes(q) ||
      s.subject.toLowerCase().includes(q) ||
      (s.batch_name || "").toLowerCase().includes(q) ||
      s.priority.toLowerCase().includes(q) ||
      s.reason.toLowerCase().includes(q)
    );
  });

  const renderModuleShell = (config: {
    formTitle: string;
    countLabel: string;
    countValue: number | string;
    countAccent?: string;
    formBody: React.ReactNode;
    toolbar?: React.ReactNode;
    tableHeaders: string[];
    tableRows: React.ReactNode;
    colSpanEmpty?: number;
  }) => (
    <div className="space-y-4">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className={`lg:col-span-7 rounded-xl border p-4 space-y-3 text-xs ${t.card}`}
        >
          <h2 className="font-bold text-sm">{config.formTitle}</h2>
          {config.formBody}
        </div>
        <div
          className={`lg:col-span-5 rounded-xl border p-5 flex flex-col justify-between ${t.card}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${t.muted}`}>
              {config.countLabel}
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E5252A]/15 text-[#ff6b5a]">
              Live
            </span>
          </div>
          <p className={`text-4xl font-bold mt-3 ${config.countAccent || ""}`}>
            {config.countValue}
          </p>
          <p className={`text-[11px] mt-2 ${t.muted}`}>
            Batches: {batches.length} · Subjects: {subjects.length}
          </p>
        </div>
      </section>

      {config.toolbar}

      <section className={`rounded-xl border overflow-x-auto ${t.card}`}>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className={`border-b border-neutral-800 ${t.muted}`}>
              {config.tableHeaders.map((h) => (
                <th key={h} className="p-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/70">
            {config.tableRows || (
              <tr>
                <td
                  colSpan={config.colSpanEmpty || 5}
                  className={`p-6 text-center ${t.muted}`}
                >
                  No records yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );

  return (
    <div className={`min-h-screen w-full flex ${t.page}`}>
      <aside
        aria-label="Admin navigation"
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
          <StrideBrandLogo collapsed={sidebarCollapsed} />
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

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!sidebarCollapsed && (
                <p
                  className={`px-2.5 mb-1.5 text-[11px] font-medium ${t.muted}`}
                >
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveModule(item.key)}
                    title={sidebarCollapsed ? item.label : undefined}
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
            </div>
          ))}

          <div>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setQuickActionsOpen((o) => !o)}
                className={`w-full flex items-center justify-between px-2.5 mb-1.5 text-[11px] font-medium cursor-pointer ${t.muted}`}
              >
                <span>Quick Actions</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${quickActionsOpen ? "" : "-rotate-90"}`}
                />
              </button>
            )}
            {(quickActionsOpen || sidebarCollapsed) && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setActiveModule("backup")}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${t.idleNav} ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <CloudUpload className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Seed Import</span>}
                </button>
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${t.idleNav} ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <FileDown className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Sample CSV</span>}
                </button>
              </div>
            )}
          </div>
        </nav>

        <div className="px-3 pb-3 pt-2 border-t border-inherit space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${t.idleNav} ${sidebarCollapsed ? "justify-center" : ""}`}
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

          <button
            type="button"
            onClick={() => {
              setActiveModule("overview");
              setSearch("High");
            }}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${t.idleNav} ${sidebarCollapsed ? "justify-center" : ""}`}
          >
            <Bell className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && (
              <span className="flex-1 text-left flex items-center justify-between">
                Needs Help
                <span className="px-1.5 py-0.5 rounded bg-[#E5252A]/20 text-[#ff6b5a] text-[10px] font-bold">
                  {stats.high}
                </span>
              </span>
            )}
          </button>

          <div
            className={`mt-2 pt-2.5 border-t border-inherit flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between px-1.5"}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#E5252A]/20 border border-[#E5252A]/40 text-[#ff6b5a] flex items-center justify-center text-xs font-bold shrink-0">
                {adminName.slice(0, 2).toUpperCase()}
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{adminName}</p>
                  <span className="text-[10px] text-[#ff6b5a]">Admin</span>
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
        className={`flex-1 min-w-0 pb-20 md:pb-8 transition-all duration-300 ${sidebarCollapsed ? "md:ml-[76px]" : "md:ml-60"}`}
      >
        <header className="px-5 py-4 border-b border-neutral-800/60 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold truncate">Hi, {adminName}</h1>
            <p className={`text-xs truncate ${t.muted}`}>
              {
                NAV_GROUPS.flatMap((g) => g.items).find(
                  (i) => i.key === activeModule,
                )?.label
              }{" "}
              · Decision-support only (no automated decisions)
            </p>
          </div>
          <select
            value={activeModule}
            onChange={(e) => setActiveModule(e.target.value as ModuleKey)}
            aria-label="Select admin module"
            className={`md:hidden px-3 py-2 rounded-lg border text-xs ${t.input}`}
          >
            {NAV_GROUPS.flatMap((g) => g.items).map((i) => (
              <option key={i.key} value={i.key}>
                {i.label}
              </option>
            ))}
          </select>
        </header>

        <main className="p-5 space-y-5">
          {toast && (
            <div className="px-4 py-2.5 rounded-xl bg-[#E5252A]/15 border border-[#E5252A]/40 text-xs text-[#ff6b5a]">
              {toast}
            </div>
          )}

          {activeModule === "overview" && (
            <>
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div
                  className={`rounded-xl border p-4 flex flex-col justify-between ${t.card}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${t.muted}`}>
                      Total Students
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                      Safe IDs
                    </span>
                  </div>
                  <div className="mt-2 flex items-end justify-between">
                    <p className="text-2xl font-bold">{stats.total}</p>
                    <svg viewBox="0 0 90 28" className="w-20 h-7">
                      <path
                        d="M2,22 Q22,18 42,14 T88,6"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 flex flex-col justify-between ${t.card}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${t.muted}`}>
                      Needs Help Now
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E5252A]/15 text-[#ff6b5a]">
                      High
                    </span>
                  </div>
                  <div className="mt-2 flex items-end justify-between">
                    <p className="text-2xl font-bold text-[#E5252A]">
                      {stats.high}
                    </p>
                    <div className="flex items-end gap-1 h-7">
                      {[35, 55, 40, 75, 100].map((h, i) => (
                        <span
                          key={i}
                          style={{ height: `${h}%` }}
                          className={`w-2 rounded-xs ${i === 4 ? "bg-[#E5252A]" : "bg-[#E5252A]/30"}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 flex flex-col justify-between ${t.card}`}
                >
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-[#FF7A59]" />
                        <span className={t.muted}>Watch Closely</span>
                      </span>
                      <span className="font-bold">{stats.moderate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-emerald-400" />
                        <span className={t.muted}>Doing Fine</span>
                      </span>
                      <span className="font-bold">{stats.low}</span>
                    </div>
                  </div>
                  <p className={`mt-2 text-[10px] ${t.muted}`}>
                    Moderate vs. Low help
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-4 flex flex-col justify-between ${t.card}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium ${t.muted}`}>
                      Dropping Marks
                    </span>
                    <span className="text-[10px] font-semibold text-[#ff6b5a]">
                      -{rules.dropAlertPoints}%+
                    </span>
                  </div>
                  <div className="mt-2 flex items-end justify-between">
                    <p className="text-2xl font-bold">{stats.declining}</p>
                    <span className={`text-[11px] ${t.muted}`}>
                      Students slipping
                    </span>
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  className={`lg:col-span-8 rounded-xl border p-5 flex flex-col justify-between ${t.card}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-sm font-semibold">
                      How Students Are Doing (Attendance vs. Marks)
                    </h2>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold">
                        Avg {stats.avgAtt}% Attendance
                      </span>
                      <button
                        type="button"
                        onClick={() => setChartAnimKey((k) => k + 1)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${t.btnGhost}`}
                      >
                        Replay Fill
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveModule("records")}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${t.btnGhost}`}
                      >
                        Records <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <WatermelonTrendChart
                    gridStroke={t.grid}
                    isDark={isDark}
                    attCurve={trendPaths.attCurve}
                    marksCurve={trendPaths.marksCurve}
                    areaFill={trendPaths.areaFill}
                    animKey={chartAnimKey}
                    hasData={students.length > 0}
                  />
                  <div className="mt-3 pt-4 border-t border-inherit grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {subjectCards.slice(0, 4).map((sub) => (
                      <div key={sub.subject}>
                        <p className={`text-[11px] truncate ${t.muted}`}>
                          {sub.subject}
                        </p>
                        <p className="text-base font-bold mt-0.5">
                          {sub.avgMarks}% avg
                        </p>
                        <p
                          className={`text-[10px] font-semibold ${sub.high > 0 ? "text-[#E5252A]" : "text-emerald-400"}`}
                        >
                          {sub.count === 0
                            ? "0 records"
                            : sub.high > 0
                              ? `${sub.high} need help now`
                              : "On track"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className={`lg:col-span-4 rounded-xl border p-5 flex flex-col justify-between ${t.card}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Who Needs Help</h2>
                    <span className="px-2 py-0.5 rounded-md bg-[#E5252A]/15 text-[#ff6b5a] text-[11px] font-semibold">
                      3 Groups
                    </span>
                  </div>
                  <div className="my-5 flex items-center justify-center">
                    <div className="relative w-40 h-40">
                      <svg
                        viewBox="0 0 140 140"
                        className="w-full h-full -rotate-90"
                      >
                        <circle
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke={t.grid}
                          strokeWidth="12"
                        />
                        {donutSegments.map((seg) => (
                          <circle
                            key={seg.label}
                            cx="70"
                            cy="70"
                            r="54"
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={`${seg.dashLen} 339.29`}
                            strokeDashoffset={-seg.offset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold">
                          {stats.total}
                        </span>
                        <span className={`text-[11px] ${t.muted}`}>
                          Students
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {donutSegments.map((seg) => (
                      <div
                        key={seg.label}
                        className="flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className={t.muted}>{seg.label}</span>
                        </span>
                        <span className="font-semibold">
                          {seg.count} · {seg.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  className={`lg:col-span-8 rounded-xl border overflow-hidden ${t.card}`}
                >
                  <div className="p-4 sm:p-5 border-b border-inherit flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Student List ({filteredStudents.length})
                      </h2>
                      <p className={`text-[11px] ${t.muted}`}>
                        Click any student to open their profile, reason &amp;
                        mentoring notes.
                      </p>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, ID, reason..."
                        className={`w-52 pl-8 pr-3 py-1.5 rounded-lg border text-xs ${t.input}`}
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr
                          className={`border-b border-inherit text-[11px] ${t.muted}`}
                        >
                          <th className="py-3 px-4">Student</th>
                          <th className="py-3 px-3">Batch / Subject</th>
                          <th className="py-3 px-3">Priority</th>
                          <th className="py-3 px-4">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800/70">
                        {filteredStudents.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className={`py-8 text-center ${t.muted}`}
                            >
                              0 students added yet.
                            </td>
                          </tr>
                        ) : (
                          filteredStudents.map((s) => (
                            <tr
                              key={s.id}
                              onClick={() => setSelectedStudentId(s.id)}
                              className="cursor-pointer hover:bg-neutral-900/50"
                            >
                              <td className="py-3 px-4">
                                <p className="font-semibold">
                                  {resolveStudentName(s)}
                                </p>
                                <p className={`text-[10px] ${t.muted}`}>
                                  {s.id}
                                </p>
                              </td>
                              <td className="py-3 px-3">
                                {s.batch_name} · {s.subject}
                              </td>
                              <td
                                className={`py-3 px-3 font-semibold ${s.priority === "High" ? "text-[#E5252A]" : s.priority === "Moderate" ? "text-[#FF7A59]" : "text-emerald-400"}`}
                              >
                                {s.priority}
                              </td>
                              <td className={`py-3 px-4 ${t.muted}`}>
                                {s.reason}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div
                  className={`lg:col-span-4 rounded-xl border p-5 space-y-3 ${t.card}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Quick Tips</h2>
                    <span className="px-2 py-0.5 rounded-md bg-[#E5252A]/15 text-[#ff6b5a] text-[10px] font-semibold">
                      Live
                    </span>
                  </div>
                  <div
                    className={`p-3.5 rounded-xl border space-y-1 ${t.subCard}`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <ShieldAlert className="w-4 h-4 text-[#E5252A]" />
                      <span>{stats.high} High Priority</span>
                    </div>
                    <p className={`text-[11px] ${t.muted}`}>
                      Doing fine: {stats.low} · Watch closely: {stats.moderate}
                    </p>
                  </div>
                  <div
                    className={`p-3.5 rounded-xl border space-y-1 ${t.subCard}`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <TrendingDown className="w-4 h-4 text-[#FF7A59]" />
                      <span>{stats.declining} Dropping Marks</span>
                    </div>
                    <p className={`text-[11px] ${t.muted}`}>
                      Rule drop alert: -{rules.dropAlertPoints}%+
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeModule === "students" &&
            renderModuleShell({
              formTitle: "Create Student Account",
              countLabel: "Filtered Students",
              countValue: filteredStudentAccounts.length,
              countAccent: "text-emerald-400",
              formBody: (
                <form
                  onSubmit={createAccount}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  <input
                    required
                    value={accName}
                    onChange={(e) => setAccName(e.target.value)}
                    placeholder="Full name"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    required
                    type="email"
                    value={accEmail}
                    onChange={(e) => setAccEmail(e.target.value)}
                    placeholder="student@zentech.in"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={accPassword}
                    onChange={(e) => setAccPassword(e.target.value)}
                    placeholder="Password"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <select
                    required
                    value={accBatch}
                    onChange={(e) => setAccBatch(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Batch / Dept</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={accCode}
                    onChange={(e) => setAccCode(e.target.value)}
                    placeholder="Student ID (STU-101)"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <button
                    disabled={submitting}
                    className="py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "Creating..." : "Create"}
                  </button>
                </form>
              ),
              toolbar: (
                <div
                  className={`rounded-xl border p-3 flex flex-wrap items-center gap-2.5 text-xs ${t.card}`}
                >
                  <div className="relative flex-1 min-w-52">
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={studentNameSearch}
                      onChange={(e) => setStudentNameSearch(e.target.value)}
                      placeholder="Search student by name, ID, email..."
                      className={`w-full pl-8 pr-3 py-2 rounded-lg border ${t.input}`}
                    />
                  </div>
                  <select
                    value={studentBatchFilter}
                    onChange={(e) => {
                      setStudentBatchFilter(e.target.value);
                      setStudentSubjectFilter("ALL");
                    }}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="ALL">All Batches</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={studentSubjectFilter}
                    onChange={(e) => setStudentSubjectFilter(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="ALL">All Subjects</option>
                    {subjectNamesList.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              ),
              tableHeaders: [
                "Student ID",
                "Name",
                "Dept / Batch",
                "Subject",
                "Delete",
              ],
              tableRows: filteredStudentAccounts.map((p) => {
                const code = (p.student_code || "").toUpperCase();
                const stuRow = students.find(
                  (s) =>
                    s.id.toUpperCase() === code ||
                    (s.student_email || "").toLowerCase() ===
                      p.email.toLowerCase(),
                );
                return (
                  <tr key={p.id}>
                    <td className="p-3 font-semibold">{code || "-"}</td>
                    <td className="p-3">{p.full_name || p.email}</td>
                    <td className="p-3">{p.batch_name || "-"}</td>
                    <td className="p-3">{stuRow?.subject || "-"}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => deleteProfileAccount(p)}
                        className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                );
              }),
            })}

          {activeModule === "teachers" &&
            renderModuleShell({
              formTitle: "Create Faculty Account",
              countLabel: "Total Faculty",
              countValue: teachers.length,
              countAccent: "text-[#FF7A59]",
              formBody: (
                <form
                  onSubmit={createAccount}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    required
                    value={accName}
                    onChange={(e) => setAccName(e.target.value)}
                    placeholder="Full name"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    required
                    type="email"
                    value={accEmail}
                    onChange={(e) => setAccEmail(e.target.value)}
                    placeholder="faculty@zentech.in"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={accPassword}
                    onChange={(e) => setAccPassword(e.target.value)}
                    placeholder="Password"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <button
                    disabled={submitting}
                    className="py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "Creating..." : "Create"}
                  </button>
                </form>
              ),
              tableHeaders: ["Faculty ID", "Name", "Email", "Role", "Delete"],
              tableRows: teachers.map((p, idx) => (
                <tr key={p.id}>
                  <td className="p-3 font-semibold">FAC-{101 + idx}</td>
                  <td className="p-3">{p.full_name || p.email}</td>
                  <td className="p-3">{p.email}</td>
                  <td className="p-3">
                    <select
                      value={p.role}
                      onChange={(e) =>
                        updateUserRole(p.id, p.email, e.target.value)
                      }
                      className={`px-2 py-1 rounded border ${t.input}`}
                    >
                      <option value="faculty">faculty</option>
                      <option value="admin">admin</option>
                      <option value="student">student</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => deleteProfileAccount(p)}
                      className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              )),
            })}

          {activeModule === "records" &&
            renderModuleShell({
              formTitle: "Lookup Student ID · Add or Update Record",
              countLabel: "Total Academic Records",
              countValue: students.length,
              formBody: (
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      value={recLookup}
                      onChange={(e) => setRecLookup(e.target.value)}
                      placeholder="Search Student ID (e.g. IT-001-SG)"
                      className={`flex-1 px-3 py-2 rounded-lg border ${t.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => loadStudentIntoRecordForm(recLookup)}
                      className="px-4 py-2 rounded-lg border border-[#E5252A]/50 text-[#ff6b5a] font-semibold cursor-pointer"
                    >
                      Find ID
                    </button>
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const cleanId = recStudentId.trim().toUpperCase();
                      if (!cleanId) return notify("Enter Student ID");
                      const existing = students.find(
                        (s) => s.id.toUpperCase() === cleanId,
                      );
                      const { error } = await supabase.from("students").upsert(
                        {
                          id: cleanId,
                          batch_name: recBatch || "General",
                          subject: recSubject.trim() || "General",
                          student_email: existing?.student_email || null,
                          attendance: Math.min(
                            100,
                            Math.max(0, Number(recAtt) || 0),
                          ),
                          test1: Math.min(100, Math.max(0, Number(recT1) || 0)),
                          test2: Math.min(100, Math.max(0, Number(recT2) || 0)),
                          test3: Math.min(100, Math.max(0, Number(recT3) || 0)),
                          assignments: Math.min(
                            100,
                            Math.max(0, Number(recAssign) || 0),
                          ),
                          status: existing?.status || "Unassigned",
                        },
                        { onConflict: "id" },
                      );
                      if (error) return notify(error.message);

                      const cleanName = recStudentName.trim();
                      if (cleanName) {
                        const targetProfile =
                          (existing?.student_email &&
                            profileByEmail.get(
                              existing.student_email.toLowerCase(),
                            )) ||
                          profileByCode.get(cleanId);
                        if (targetProfile) {
                          await supabase
                            .from("profiles")
                            .update({
                              full_name: cleanName,
                              batch_name: recBatch || targetProfile.batch_name,
                            })
                            .eq("id", targetProfile.id);
                        }
                      }

                      await logAudit("UPSERT_RECORD", cleanId);
                      notify(`Saved record for ${cleanId}`);
                      await loadAll();
                    }}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  >
                    <input
                      required
                      value={recStudentId}
                      onChange={(e) => setRecStudentId(e.target.value)}
                      placeholder="Student ID"
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    />
                    <input
                      value={recStudentName}
                      onChange={(e) => setRecStudentName(e.target.value)}
                      placeholder="Student Name"
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    />
                    <select
                      value={recBatch}
                      onChange={(e) => setRecBatch(e.target.value)}
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    >
                      <option value="">Batch / Dept</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <select
                      required
                      value={recSubject}
                      onChange={(e) => setRecSubject(e.target.value)}
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    >
                      <option value="">Subject</option>
                      {subjectNamesList.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={recAtt}
                      onChange={(e) => setRecAtt(e.target.value)}
                      placeholder="Att %"
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={recT3}
                      onChange={(e) => setRecT3(e.target.value)}
                      placeholder="Marks %"
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={recAssign}
                      onChange={(e) => setRecAssign(e.target.value)}
                      placeholder="Work %"
                      className={`px-3 py-2 rounded-lg border ${t.input}`}
                    />
                    <button className="py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                      Save / Update
                    </button>
                  </form>
                </div>
              ),
              tableHeaders: [
                "Student ID",
                "Name",
                "Priority & Reason",
                "Profile",
                "Delete",
              ],
              tableRows: analyzedStudents.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => loadStudentIntoRecordForm(s.id)}
                  className="cursor-pointer hover:bg-neutral-900/50"
                >
                  <td className="p-3 font-semibold">{s.id}</td>
                  <td className="p-3">{resolveStudentName(s)}</td>
                  <td className="p-3">
                    <span className="font-semibold text-[#E5252A]">
                      {s.priority}
                    </span>{" "}
                    · {s.reason}
                  </td>
                  <td
                    className="p-3"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStudentId(s.id);
                    }}
                  >
                    <button
                      type="button"
                      className="text-[#FF7A59] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Open
                    </button>
                  </td>
                  <td
                    className="p-3"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteStudentRecord(s.id, s.student_email);
                    }}
                  >
                    <button
                      type="button"
                      className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              )),
            })}

          {activeModule === "attendance" &&
            renderModuleShell({
              formTitle: "Mark Student Attendance",
              countLabel: "Avg Attendance %",
              countValue: `${stats.avgAtt}%`,
              countAccent: "text-emerald-400",
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const stu = students.find((s) => s.id === attStudentId);
                    if (!stu) return notify("Select a student");
                    const { error } = await supabase
                      .from("attendance_logs")
                      .insert({
                        student_id: stu.id,
                        batch_name: stu.batch_name || "General",
                        subject: stu.subject,
                        present: attPresent,
                      });
                    if (error) return notify(error.message);
                    const nextAtt = attPresent
                      ? Math.min(100, stu.attendance + 2)
                      : Math.max(0, stu.attendance - 3);
                    await supabase
                      .from("students")
                      .update({ attendance: nextAtt })
                      .eq("id", stu.id);
                    await logAudit(
                      "MARK_ATTENDANCE",
                      `${stu.id}:${attPresent ? "P" : "A"}`,
                    );
                    notify("Attendance saved");
                    await loadAll();
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <select
                    required
                    value={attStudentId}
                    onChange={(e) => setAttStudentId(e.target.value)}
                    className={`flex-1 min-w-44 px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Select Student</option>
                    {filteredAttendanceStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {resolveStudentName(s)} ({s.id}) · {s.batch_name} ·{" "}
                        {s.subject}
                      </option>
                    ))}
                  </select>
                  <select
                    value={attPresent ? "P" : "A"}
                    onChange={(e) => setAttPresent(e.target.value === "P")}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="P">Present</option>
                    <option value="A">Absent</option>
                  </select>
                  <button className="px-4 py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Save
                  </button>
                </form>
              ),
              toolbar: (
                <div
                  className={`rounded-xl border p-3 flex flex-wrap items-center gap-2.5 text-xs ${t.card}`}
                >
                  <input
                    value={attSearch}
                    onChange={(e) => setAttSearch(e.target.value)}
                    placeholder="Search student name or ID..."
                    className={`flex-1 min-w-44 px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <select
                    value={attBatchFilter}
                    onChange={(e) => setAttBatchFilter(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="ALL">All Batches</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={attSubjectFilter}
                    onChange={(e) => setAttSubjectFilter(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="ALL">All Subjects</option>
                    {subjectNamesList.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              ),
              tableHeaders: [
                "Student",
                "Batch",
                "Subject",
                "Attendance %",
                "Priority",
              ],
              tableRows: filteredAttendanceStudents.map((s) => (
                <tr key={s.id}>
                  <td className="p-3">
                    <p className="font-semibold">{resolveStudentName(s)}</p>
                    <p className={`text-[10px] ${t.muted}`}>{s.id}</p>
                  </td>
                  <td className="p-3">{s.batch_name}</td>
                  <td className="p-3">{s.subject}</td>
                  <td className="p-3 font-bold">{s.attendance}%</td>
                  <td className="p-3">{s.priority}</td>
                </tr>
              )),
            })}

          {activeModule === "exams" &&
            renderModuleShell({
              formTitle: "Record Exam Score (Subject-Fetched)",
              countLabel: "Total Exam Results",
              countValue: exams.length,
              countAccent: "text-[#FF7A59]",
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const stu = students.find((s) => s.id === examStudentId);
                    if (!stu) return notify("Select a student");
                    const chosenSub = examSubjectName || stu.subject;
                    const marks = Math.min(
                      100,
                      Math.max(0, Number(examMarks) || 0),
                    );
                    const { error } = await supabase
                      .from("exam_results")
                      .insert({
                        student_id: stu.id,
                        subject: chosenSub,
                        exam_name: `${chosenSub} Exam`,
                        marks,
                      });
                    if (error) return notify(error.message);
                    await supabase
                      .from("students")
                      .update({ subject: chosenSub, test3: marks })
                      .eq("id", stu.id);
                    await logAudit("ADD_EXAM_RESULT", `${stu.id}:${marks}%`);
                    setExamMarks("");
                    notify("Exam result saved");
                    await loadAll();
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <select
                    required
                    value={examStudentId}
                    onChange={(e) => setExamStudentId(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Student</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {resolveStudentName(s)} ({s.id})
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={examSubjectName}
                    onChange={(e) => setExamSubjectName(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Select Subject / Exam</option>
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.name}>
                        {sub.name} · {sub.batch_name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="number"
                    min={0}
                    max={100}
                    value={examMarks}
                    onChange={(e) => setExamMarks(e.target.value)}
                    placeholder="Marks Scored %"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <button className="py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Save Score
                  </button>
                </form>
              ),
              tableHeaders: [
                "Student",
                "Batch",
                "Subject / Exam",
                "Marks Scored",
                "Delete",
              ],
              tableRows: exams.map((ex) => {
                const stu = students.find((s) => s.id === ex.student_id);
                return (
                  <tr key={ex.id}>
                    <td className="p-3 font-semibold">
                      {stu ? resolveStudentName(stu) : ex.student_id}
                    </td>
                    <td className="p-3">{stu?.batch_name || "General"}</td>
                    <td className="p-3">{ex.exam_name || ex.subject}</td>
                    <td className="p-3 font-bold text-[#E5252A]">
                      {ex.marks}%
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase
                            .from("exam_results")
                            .delete()
                            .eq("id", ex.id);
                          await loadAll();
                        }}
                        className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                );
              }),
            })}

          {activeModule === "academics" &&
            renderModuleShell({
              formTitle: "Create Batch / Department",
              countLabel: "Total Batches",
              countValue: batches.length,
              countAccent: "text-[#E5252A]",
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const cleanBatch = batchInput.trim();
                    if (!cleanBatch) return;
                    const { error } = await supabase
                      .from("batches")
                      .upsert({ name: cleanBatch }, { onConflict: "name" });
                    if (error) return notify(error.message);
                    await logAudit("CREATE_BATCH", cleanBatch);
                    setBatchInput("");
                    notify("Batch added");
                    await loadAll();
                  }}
                  className="flex gap-2"
                >
                  <input
                    required
                    value={batchInput}
                    onChange={(e) => setBatchInput(e.target.value)}
                    placeholder="e.g. IT, CS, BMS, COMMERCE"
                    className={`flex-1 px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <button className="px-4 py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Add Batch
                  </button>
                </form>
              ),
              tableHeaders: [
                "Batch / Dept",
                "Courses",
                "Students",
                "Status",
                "Delete",
              ],
              tableRows: batches.map((b) => (
                <tr key={b.id}>
                  <td className="p-3 font-semibold">{b.name}</td>
                  <td className="p-3">
                    {subjects.filter((s) => s.batch_name === b.name).length}
                  </td>
                  <td className="p-3">
                    {students.filter((s) => s.batch_name === b.name).length}
                  </td>
                  <td className="p-3 text-emerald-400">Active</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from("batches").delete().eq("id", b.id);
                        await logAudit("DELETE_BATCH", b.name);
                        await loadAll();
                      }}
                      className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              )),
            })}

          {activeModule === "subjects" &&
            renderModuleShell({
              formTitle: "Assign Subject to Batch & Faculty",
              countLabel: "Total Subjects",
              countValue: subjects.length,
              countAccent: "text-[#FF7A59]",
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const fac = teachers.find((f) => f.email === subFaculty);
                    if (!fac) return notify("Select faculty");
                    const { error } = await supabase
                      .from("subjects")
                      .insert({
                        name: subName.trim(),
                        batch_name: subBatch,
                        faculty_email: fac.email,
                        faculty_name: fac.full_name || fac.email,
                      });
                    if (error) return notify(error.message);
                    await logAudit(
                      "ALLOT_SUBJECT",
                      `${subName.trim()}:${subBatch}:${fac.email}`,
                    );
                    setSubName("");
                    notify("Subject assigned");
                    await loadAll();
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    required
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="Subject Name"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <select
                    required
                    value={subBatch}
                    onChange={(e) => setSubBatch(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Select Batch</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={subFaculty}
                    onChange={(e) => setSubFaculty(e.target.value)}
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Select Faculty</option>
                    {teachers.map((f) => (
                      <option key={f.id} value={f.email}>
                        {f.full_name || f.email}
                      </option>
                    ))}
                  </select>
                  <button className="py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Assign
                  </button>
                </form>
              ),
              tableHeaders: ["Subject", "Batch", "Faculty", "Email", "Delete"],
              tableRows: subjects.map((sub) => (
                <tr key={sub.id}>
                  <td className="p-3 font-semibold">{sub.name}</td>
                  <td className="p-3">{sub.batch_name}</td>
                  <td className="p-3">{sub.faculty_name}</td>
                  <td className="p-3">{sub.faculty_email}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase
                          .from("subjects")
                          .delete()
                          .eq("id", sub.id);
                        await logAudit("DELETE_SUBJECT", sub.name);
                        await loadAll();
                      }}
                      className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              )),
            })}

          {activeModule === "reports" && (
            <div className="space-y-4">
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  className={`lg:col-span-8 rounded-xl border p-5 space-y-3 ${t.card}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold">
                      Attendance vs. Marks Analytics
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={exportReportCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5252A] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={exportBackupJson}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
                      >
                        <Download className="w-3.5 h-3.5" /> Export JSON
                      </button>
                    </div>
                  </div>
                  <WatermelonTrendChart
                    gridStroke={t.grid}
                    isDark={isDark}
                    attCurve={trendPaths.attCurve}
                    marksCurve={trendPaths.marksCurve}
                    areaFill={trendPaths.areaFill}
                    animKey={chartAnimKey + 10}
                    hasData={students.length > 0}
                  />
                </div>

                <div
                  className={`lg:col-span-4 rounded-xl border p-5 flex flex-col justify-between ${t.card}`}
                >
                  <h2 className="text-sm font-semibold">Priority Breakdown</h2>
                  <div className="my-4 flex items-center justify-center">
                    <div className="relative w-36 h-36">
                      <svg
                        viewBox="0 0 140 140"
                        className="w-full h-full -rotate-90"
                      >
                        <circle
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke={t.grid}
                          strokeWidth="12"
                        />
                        {donutSegments.map((seg) => (
                          <circle
                            key={seg.label}
                            cx="70"
                            cy="70"
                            r="54"
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={`${seg.dashLen} 339.29`}
                            strokeDashoffset={-seg.offset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold">
                          {stats.total}
                        </span>
                        <span className={`text-[10px] ${t.muted}`}>
                          Students
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {donutSegments.map((seg) => (
                      <div key={seg.label} className="flex justify-between">
                        <span className={t.muted}>{seg.label}</span>
                        <span className="font-bold">{seg.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section
                className={`rounded-xl border overflow-x-auto ${t.card}`}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={`border-b border-neutral-800 ${t.muted}`}>
                      <th className="p-3">Student</th>
                      <th className="p-3">Batch / Subject</th>
                      <th className="p-3">Priority</th>
                      <th className="p-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/70">
                    {analyzedStudents.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedStudentId(s.id)}
                        className="cursor-pointer hover:bg-neutral-900/50"
                      >
                        <td className="p-3">
                          <p className="font-semibold">
                            {resolveStudentName(s)}
                          </p>
                          <p className={`text-[10px] ${t.muted}`}>{s.id}</p>
                        </td>
                        <td className="p-3">
                          {s.batch_name} · {s.subject}
                        </td>
                        <td className="p-3 font-semibold text-[#E5252A]">
                          {s.priority}
                        </td>
                        <td className="p-3">{s.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}

          {activeModule === "users" &&
            renderModuleShell({
              formTitle: "Assign User Role",
              countLabel: "Total Users",
              countValue: profiles.length,
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const target = profiles.find((p) => p.id === roleTargetId);
                    if (!target) return notify("Select user");
                    await updateUserRole(
                      target.id,
                      target.email,
                      roleTargetValue,
                    );
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <select
                    required
                    value={roleTargetId}
                    onChange={(e) => setRoleTargetId(e.target.value)}
                    className={`flex-1 min-w-44 px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="">Select User</option>
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.email}
                      </option>
                    ))}
                  </select>
                  <select
                    value={roleTargetValue}
                    onChange={(e) =>
                      setRoleTargetValue(
                        e.target.value as "admin" | "faculty" | "student",
                      )
                    }
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  >
                    <option value="admin">admin</option>
                    <option value="faculty">faculty</option>
                    <option value="student">student</option>
                  </select>
                  <button className="px-4 py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Update
                  </button>
                </form>
              ),
              tableHeaders: ["Name", "Batch", "Email", "Role", "Delete"],
              tableRows: profiles.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-semibold">
                    {p.full_name || p.email}
                  </td>
                  <td className="p-3">{p.batch_name || "-"}</td>
                  <td className="p-3">{p.email}</td>
                  <td className="p-3 uppercase font-semibold text-[#E5252A]">
                    {p.role}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => deleteProfileAccount(p)}
                      className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              )),
            })}

          {activeModule === "audit" &&
            renderModuleShell({
              formTitle: "Log Admin Action",
              countLabel: "Total Audit Events",
              countValue: auditLogs.length,
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await logAudit(
                      auditAction.trim() || "NOTE",
                      auditTarget.trim() || "admin",
                    );
                    setAuditTarget("");
                    notify("Audit logged");
                    await loadAll();
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <input
                    value={auditAction}
                    onChange={(e) => setAuditAction(e.target.value)}
                    placeholder="Action"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    required
                    value={auditTarget}
                    onChange={(e) => setAuditTarget(e.target.value)}
                    placeholder="Target"
                    className={`flex-1 min-w-44 px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <button className="px-4 py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Log
                  </button>
                </form>
              ),
              tableHeaders: ["Action", "Target", "Actor", "Time", "Source"],
              tableRows: auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3 font-bold text-[#E5252A]">{log.action}</td>
                  <td className="p-3">{log.target}</td>
                  <td className="p-3">{log.actor_email}</td>
                  <td className="p-3">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="p-3">Supabase</td>
                </tr>
              )),
            })}

          {activeModule === "backup" &&
            renderModuleShell({
              formTitle:
                "Seed Import (Auth + Subjects) · Backup · Factory Reset",
              countLabel: "Backed-Up Tables",
              countValue: 6,
              formBody: (
                <div className="space-y-3">
                  <input
                    ref={seedStudentsRef}
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const parsed = parseCsvRows(
                          String(ev.target?.result || ""),
                        );
                        setStagedStudents(parsed);
                        notify(`Staged ${parsed.length} student rows`);
                      };
                      reader.readAsText(file);
                      e.target.value = "";
                    }}
                  />
                  <input
                    ref={seedFacultyRef}
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const parsed = parseCsvRows(
                          String(ev.target?.result || ""),
                        );
                        setStagedFaculty(parsed);
                        notify(`Staged ${parsed.length} faculty rows`);
                      };
                      reader.readAsText(file);
                      e.target.value = "";
                    }}
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => seedFacultyRef.current?.click()}
                      className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${t.btnGhost}`}
                    >
                      Load Faculty CSV ({stagedFaculty.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => seedStudentsRef.current?.click()}
                      className={`px-3 py-2 rounded-lg border font-semibold cursor-pointer ${t.btnGhost}`}
                    >
                      Load Students CSV ({stagedStudents.length})
                    </button>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={runSeedImport}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <CloudUpload className="w-4 h-4" />
                      {seeding ? "Provisioning..." : "Run Seed Import"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={exportBackupJson}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-semibold cursor-pointer ${t.btnGhost}`}
                    >
                      <Download className="w-4 h-4" /> Download JSON Backup
                    </button>
                    <button
                      type="button"
                      onClick={factoryResetData}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5252A]/50 text-[#ff6b5a] font-semibold hover:bg-[#E5252A]/10 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Factory Reset (Keep Demo
                      Accounts)
                    </button>
                  </div>
                </div>
              ),
              tableHeaders: ["Table", "Scope", "Rows", "Storage", "Status"],
              tableRows: [
                ["profiles", "Accounts", profiles.length, "Postgres", "Ready"],
                ["batches", "Batches", batches.length, "Postgres", "Ready"],
                ["subjects", "Subjects", subjects.length, "Postgres", "Ready"],
                ["students", "Records", students.length, "Postgres", "Ready"],
              ].map(([name, scope, count, store, status]) => (
                <tr key={String(name)}>
                  <td className="p-3 font-semibold">{name}</td>
                  <td className="p-3">{scope}</td>
                  <td className="p-3">{count}</td>
                  <td className="p-3">{store}</td>
                  <td className="p-3 text-emerald-400">{status}</td>
                </tr>
              )),
            })}

          {activeModule === "settings" &&
            renderModuleShell({
              formTitle: "Update Rule Thresholds",
              countLabel: "Active Rule Config ID",
              countValue: "#1",
              formBody: (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const { error } = await supabase
                      .from("rule_configs")
                      .upsert(
                        {
                          id: 1,
                          high_attendance_below: rules.highAttendanceBelow,
                          high_marks_below: rules.highMarksBelow,
                          high_assignments_below: rules.highAssignmentsBelow,
                          mod_attendance_below: rules.modAttendanceBelow,
                          mod_marks_below: rules.modMarksBelow,
                          mod_assignments_below: rules.modAssignmentsBelow,
                          drop_alert_points: rules.dropAlertPoints,
                        },
                        { onConflict: "id" },
                      );
                    if (error) return notify(error.message);
                    await logAudit("UPDATE_RULES", "rule_configs:1");
                    notify("Settings saved");
                  }}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="number"
                    value={rules.highAttendanceBelow}
                    onChange={(e) =>
                      setRules((r) => ({
                        ...r,
                        highAttendanceBelow: Number(e.target.value),
                      }))
                    }
                    placeholder="High Att <"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    type="number"
                    value={rules.highMarksBelow}
                    onChange={(e) =>
                      setRules((r) => ({
                        ...r,
                        highMarksBelow: Number(e.target.value),
                      }))
                    }
                    placeholder="High Marks <"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <input
                    type="number"
                    value={rules.highAssignmentsBelow}
                    onChange={(e) =>
                      setRules((r) => ({
                        ...r,
                        highAssignmentsBelow: Number(e.target.value),
                      }))
                    }
                    placeholder="High Work <"
                    className={`px-3 py-2 rounded-lg border ${t.input}`}
                  />
                  <button className="py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                    Save
                  </button>
                </form>
              ),
              tableHeaders: [
                "Rule",
                "Scope",
                "High <",
                "Moderate <",
                "Drop Alert",
              ],
              tableRows: [
                <tr key="rule-1">
                  <td className="p-3 font-semibold">Global Thresholds</td>
                  <td className="p-3">All Batches</td>
                  <td className="p-3 text-[#E5252A]">
                    {rules.highAttendanceBelow}% / {rules.highMarksBelow}%
                  </td>
                  <td className="p-3 text-[#FF7A59]">
                    {rules.modAttendanceBelow}% / {rules.modMarksBelow}%
                  </td>
                  <td className="p-3">-{rules.dropAlertPoints}%</td>
                </tr>,
              ],
            })}
        </main>
      </div>

      <StudentProfileModal
        student={
          selectedStudent
            ? {
                id: selectedStudent.id,
                name: resolveStudentName(selectedStudent),
                email: selectedStudent.student_email,
                batch: selectedStudent.batch_name,
                subject: selectedStudent.subject,
                attendance: selectedStudent.attendance,
                test1: selectedStudent.test1,
                test2: selectedStudent.test2,
                test3: selectedStudent.test3,
                assignments: selectedStudent.assignments,
                priority: selectedStudent.priority,
                reason: selectedStudent.reason,
                mentoringAction: selectedStudent.mentoringAction,
                status: selectedStudent.status,
              }
            : null
        }
        notes={selectedStudent ? notesByStudent[selectedStudent.id] || [] : []}
        onClose={() => setSelectedStudentId(null)}
        onAddNote={async (noteText) => {
          if (!selectedStudent) return;
          const { error } = await supabase.from("mentoring_notes").insert({
            student_id: selectedStudent.id,
            author: adminName,
            note: noteText,
          });
          if (error) return notify(error.message);
          await logAudit("ADD_MENTORING_NOTE", selectedStudent.id);
          notify("Mentoring note saved");
          await loadAll();
        }}
        onDelete={
          selectedStudent
            ? () =>
                deleteStudentRecord(
                  selectedStudent.id,
                  selectedStudent.student_email,
                )
            : undefined
        }
        initialDark={isDark}
      />

      <nav
        aria-label="Mobile navigation"
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t grid grid-cols-4 ${t.side}`}
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveModule(item.key)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer ${active ? "text-[#E5252A]" : t.muted}`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 rounded-b-full bg-[#E5252A]" />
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
