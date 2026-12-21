"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  getCurrentSessionUser,
  signOutUser,
  ROLE_ROUTES,
} from "@/lib/authService";
import { hideGlobalLoader } from "../components/GlobalLoader";
import {
  LayoutDashboard,
  Award,
  MessageSquareText,
  BookOpen,
  LogOut,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

type StudentModuleKey = "overview" | "exams" | "notes" | "subjects";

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

interface ExamRow {
  id: string;
  student_id: string;
  subject: string;
  exam_name: string;
  marks: number;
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
  { key: "exams", label: "Exams", icon: Award },
  { key: "notes", label: "Notes", icon: MessageSquareText },
  { key: "subjects", label: "Subjects", icon: BookOpen },
];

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

    const initialRaw = window.location.hash.replace(/^#/, "") as StudentModuleKey;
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
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [notes, setNotes] = useState<MentoringNoteRow[]>([]);
  const [rules, setRules] = useState<RuleConfig>(DEFAULT_RULES);

  const loadStudentData = async (email: string, profile: ProfileRow | null) => {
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
        (s) => (s.student_email || "").toLowerCase() === cleanEmail,
      ) ||
      (code
        ? allStudents.find((s) => s.id.trim().toUpperCase() === code)
        : undefined) ||
      null;

    setRecord(matched);
    const targetId = matched?.id || code;

    if (subRes.data) {
      const allSubs = subRes.data as SubjectRow[];
      const effectiveBatch = matched?.batch_name || profile?.batch_name;
      setSubjects(
        effectiveBatch
          ? allSubs.filter((s) => s.batch_name === effectiveBatch)
          : allSubs,
      );
    }

    if (targetId) {
      const [exRes, noteRes] = await Promise.all([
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
      ]);
      if (exRes.data) setExams(exRes.data as ExamRow[]);
      if (noteRes.data) setNotes(noteRes.data as MentoringNoteRow[]);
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

      await loadStudentData(email, profileRow);
      if (!active) return;
      setAuthorized(true);
      hideGlobalLoader();
    }
    verify();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!authorized || !studentEmail) return;
    const channel = supabase
      .channel("stride-student-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        () =>
          loadStudentData(studentEmail, {
            id: "",
            email: studentEmail,
            role: "student",
            full_name: studentName,
            batch_name: batchName,
            student_code: studentCode,
          }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mentoring_notes" },
        () =>
          loadStudentData(studentEmail, {
            id: "",
            email: studentEmail,
            role: "student",
            full_name: studentName,
            batch_name: batchName,
            student_code: studentCode,
          }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authorized, studentEmail, studentName, batchName, studentCode]);

  const analysis = useMemo(() => {
    if (!record) return null;
    return classifyStudent(record, rules);
  }, [record, rules]);

  const trendPaths = useMemo(() => {
    const toY = (pct: number) =>
      Math.max(24, Math.min(184, 184 - (pct / 100) * 160));
    const mPts = [
      record?.test1 ?? 0,
      record?.test2 ?? 0,
      record?.test3 ?? 0,
      record?.assignments ?? 0,
    ].map(toY);
    const att = record?.attendance ?? 0;
    const aPts = [att, att, att, att].map(toY);
    const xs = [55, 225, 425, 620];
    const marksCurve = `M ${xs[0]} ${mPts[0]} C 145 ${mPts[0] - 8}, 160 ${mPts[1] + 6}, ${xs[1]} ${mPts[1]} C 320 ${mPts[1] - 10}, 355 ${mPts[2] + 8}, ${xs[2]} ${mPts[2]} C 520 ${mPts[2] - 8}, 570 ${mPts[3] + 4}, ${xs[3]} ${mPts[3]}`;
    const attCurve = `M ${xs[0]} ${aPts[0]} L ${xs[3]} ${aPts[3]}`;
    const areaFill = `${marksCurve} L ${xs[3]} 184 L ${xs[0]} 184 Z`;
    return { marksCurve, attCurve, areaFill };
  }, [record]);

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
        <header className="px-5 py-4 border-b border-neutral-800/60 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold truncate">Hi, {studentName}</h1>
            <p className={`text-xs truncate ${t.muted}`}>
              {record?.batch_name || batchName || "General"} ·{" "}
              {record?.subject || "Read-Only View"} · Decision-support only
            </p>
          </div>
          <select
            value={activeModule}
            onChange={(e) =>
              setActiveModule(e.target.value as StudentModuleKey)
            }
            className={`md:hidden px-3 py-2 rounded-lg border text-xs ${t.input}`}
          >
            {NAV_ITEMS.map((i) => (
              <option key={i.key} value={i.key}>
                {i.label}
              </option>
            ))}
          </select>
        </header>

        <main className="p-5 space-y-5">
          {!record ? (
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
          ) : (
            <>
              {activeModule === "overview" && (
                <>
                  <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className={`rounded-xl border p-4 ${t.card}`}>
                      <span className={`text-xs ${t.muted}`}>Attendance</span>
                      <p className="text-2xl font-bold mt-2">
                        {record.attendance}%
                      </p>
                    </div>
                    <div className={`rounded-xl border p-4 ${t.card}`}>
                      <span className={`text-xs ${t.muted}`}>Latest Marks</span>
                      <p className="text-2xl font-bold mt-2 text-[#E5252A]">
                        {record.test3}%
                      </p>
                    </div>
                    <div className={`rounded-xl border p-4 ${t.card}`}>
                      <span className={`text-xs ${t.muted}`}>Homework</span>
                      <p className="text-2xl font-bold mt-2 text-[#FF7A59]">
                        {record.assignments}%
                      </p>
                    </div>
                    <div className={`rounded-xl border p-4 ${t.card}`}>
                      <span className={`text-xs ${t.muted}`}>
                        Support Status
                      </span>
                      <p className={`text-2xl font-bold mt-2 ${priorityColor}`}>
                        {analysis?.priority}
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
                          <Sparkles className="w-3.5 h-3.5 text-[#E5252A]" />
                          <span>Mentoring Notes: {notes.length}</span>
                        </div>
                        <p className={`text-[11px] mt-1 ${t.muted}`}>
                          Open Mentoring Notes in the rail to read faculty
                          feedback.
                        </p>
                      </div>
                    </div>
                  </section>
                </>
              )}

              {activeModule === "exams" && (
                <div className={`rounded-xl border overflow-x-auto ${t.card}`}>
                  <table className="w-full text-left text-xs">
                    <thead className={`border-b border-neutral-800 ${t.muted}`}>
                      <tr>
                        <th className="p-3">Exam</th>
                        <th className="p-3">Subject</th>
                        <th className="p-3">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/70">
                      {exams.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className={`p-6 text-center ${t.muted}`}
                          >
                            No exam results recorded yet.
                          </td>
                        </tr>
                      ) : (
                        exams.map((ex) => (
                          <tr key={ex.id}>
                            <td className="p-3 font-semibold">
                              {ex.exam_name}
                            </td>
                            <td className="p-3">{ex.subject}</td>
                            <td className="p-3 font-bold text-[#E5252A]">
                              {ex.marks}%
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeModule === "notes" && (
                <div className="space-y-3">
                  {notes.length === 0 ? (
                    <div
                      className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
                    >
                      No mentoring notes have been shared with you yet.
                    </div>
                  ) : (
                    notes.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-4 text-xs space-y-1 ${t.card}`}
                      >
                        <div className="flex justify-between text-[11px]">
                          <span className="font-bold text-[#E5252A]">
                            {n.author}
                          </span>
                          <span className={t.muted}>
                            {new Date(n.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p>{n.note}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeModule === "subjects" && (
                <div className={`rounded-xl border overflow-x-auto ${t.card}`}>
                  <table className="w-full text-left text-xs">
                    <thead className={`border-b border-neutral-800 ${t.muted}`}>
                      <tr>
                        <th className="p-3">Subject</th>
                        <th className="p-3">Batch</th>
                        <th className="p-3">Faculty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/70">
                      {subjects.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className={`p-6 text-center ${t.muted}`}
                          >
                            No subjects listed for your batch yet.
                          </td>
                        </tr>
                      ) : (
                        subjects.map((sub) => (
                          <tr key={sub.id}>
                            <td className="p-3 font-semibold">{sub.name}</td>
                            <td className="p-3">{sub.batch_name}</td>
                            <td className="p-3">{sub.faculty_name}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </main>
      </div>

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
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer ${
                active ? "text-[#E5252A]" : t.muted
              }`}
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
