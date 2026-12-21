"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  LayoutDashboard,
  BarChart3,
  SlidersHorizontal,
  Users,
  BookOpen,
  ClipboardCheck,
  Settings,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Upload,
  Plus,
  Download,
  LogOut,
  Search,
  Eye,
  X,
  FileSpreadsheet,
  Sparkles,
  ArrowUpRight,
  ChevronDown,
  ShieldAlert,
  TrendingDown,
  MessageSquarePlus,
  FileDown,
} from "lucide-react";

type Priority =
  | "High Support Priority"
  | "Moderate Support Priority"
  | "Low Support Priority";

type TabId = "overview" | "students" | "rules" | "subjects";

interface StudentRecord {
  id: string;
  subject: string;
  attendance: number;
  prevMarks: number;
  marks: number;
  assignments: number;
}

interface MentoringNote {
  id: string;
  date: string;
  note: string;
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

interface AnalyzedStudent extends StudentRecord {
  priority: Priority;
  reasons: string[];
  isDeclining: boolean;
  dropAmount: number;
  mentoringAction: string;
}

const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: "STU-1001",
    subject: "Data Structures",
    attendance: 54,
    prevMarks: 62,
    marks: 41,
    assignments: 48,
  },
  {
    id: "STU-1002",
    subject: "Database Systems",
    attendance: 68,
    prevMarks: 64,
    marks: 58,
    assignments: 72,
  },
  {
    id: "STU-1003",
    subject: "Operating Systems",
    attendance: 91,
    prevMarks: 82,
    marks: 86,
    assignments: 95,
  },
  {
    id: "STU-1004",
    subject: "Data Structures",
    attendance: 61,
    prevMarks: 60,
    marks: 45,
    assignments: 55,
  },
  {
    id: "STU-1005",
    subject: "Computer Networks",
    attendance: 74,
    prevMarks: 78,
    marks: 64,
    assignments: 68,
  },
  {
    id: "STU-1006",
    subject: "Database Systems",
    attendance: 88,
    prevMarks: 75,
    marks: 79,
    assignments: 90,
  },
  {
    id: "STU-1007",
    subject: "Operating Systems",
    attendance: 58,
    prevMarks: 68,
    marks: 52,
    assignments: 40,
  },
  {
    id: "STU-1008",
    subject: "Computer Networks",
    attendance: 82,
    prevMarks: 74,
    marks: 76,
    assignments: 84,
  },
];

const DEFAULT_RULES: RuleConfig = {
  highAttendanceBelow: 65,
  highMarksBelow: 50,
  highAssignmentsBelow: 60,
  modAttendanceBelow: 75,
  modMarksBelow: 65,
  modAssignmentsBelow: 75,
  dropAlertPoints: 10,
};

function evaluateStudent(
  student: StudentRecord,
  rules: RuleConfig,
): AnalyzedStudent {
  const highReasons: string[] = [];
  const modReasons: string[] = [];

  const dropAmount = student.prevMarks - student.marks;
  const isDeclining = dropAmount >= rules.dropAlertPoints;

  if (student.attendance < rules.highAttendanceBelow) {
    highReasons.push(
      `Attendance is too low (${student.attendance}% — needs at least ${rules.highAttendanceBelow}%)`,
    );
  } else if (student.attendance < rules.modAttendanceBelow) {
    modReasons.push(
      `Attendance is slipping (${student.attendance}% — goal is ${rules.modAttendanceBelow}%)`,
    );
  }

  if (student.marks < rules.highMarksBelow) {
    highReasons.push(
      `Exam marks are too low (${student.marks}% — needs at least ${rules.highMarksBelow}%)`,
    );
  } else if (student.marks < rules.modMarksBelow) {
    modReasons.push(
      `Exam marks need a boost (${student.marks}% — goal is ${rules.modMarksBelow}%)`,
    );
  }

  if (student.assignments < rules.highAssignmentsBelow) {
    highReasons.push(
      `Too many missed assignments (${student.assignments}% done — needs ${rules.highAssignmentsBelow}%)`,
    );
  } else if (student.assignments < rules.modAssignmentsBelow) {
    modReasons.push(
      `Some assignments are missing (${student.assignments}% done — goal is ${rules.modAssignmentsBelow}%)`,
    );
  }

  if (isDeclining) {
    modReasons.push(
      `Marks dropped by ${dropAmount}% (went from ${student.prevMarks}% down to ${student.marks}%)`,
    );
  }

  if (highReasons.length > 0) {
    return {
      ...student,
      priority: "High Support Priority",
      reasons: isDeclining
        ? [...highReasons, `Marks dropped by ${dropAmount}% since last test`]
        : highReasons,
      isDeclining,
      dropAmount,
      mentoringAction:
        "Meet 1-on-1 with this student within 2 days. Check what is blocking them and make a simple 2-week catch-up plan.",
    };
  }

  if (modReasons.length > 0) {
    return {
      ...student,
      priority: "Moderate Support Priority",
      reasons: modReasons,
      isDeclining,
      dropAmount,
      mentoringAction:
        "Pair with a study buddy or do a quick check-in next week so their scores don't drop further.",
    };
  }

  return {
    ...student,
    priority: "Low Support Priority",
    reasons: ["Doing great! Attendance, marks, and homework are all on track."],
    isDeclining: false,
    dropAmount,
    mentoringAction:
      "No extra help needed right now. Encourage them to keep it up or help mentor other students.",
  };
}

function AutoFillTrendChart({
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
  const [size, setSize] = useState({ width: 640, height: 220 });
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(185, Math.min(260, Math.round(w * 0.34)));
      setSize({ width: w, height: h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setFilled(false);
    const raf = requestAnimationFrame(() => {
      const timer = setTimeout(() => setFilled(true), 60);
      return () => clearTimeout(timer);
    });
    return () => cancelAnimationFrame(raf);
  }, [animKey, size.width]);

  const clipId = `trend-fill-${animKey}`;
  const gradId = `strideRedFill-${animKey}`;

  return (
    <div ref={containerRef} className="w-full">
      <svg
        key={animKey}
        viewBox="0 0 640 220"
        preserveAspectRatio="none"
        style={{ width: "100%", height: `${size.height}px` }}
        className="block rounded-lg overflow-hidden"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E5252A" stopOpacity="0.38" />
            <stop offset="65%" stopColor="#FF7A59" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#E5252A" stopOpacity="0.0" />
          </linearGradient>

          <clipPath id={clipId}>
            <rect
              x="0"
              y="0"
              height="220"
              width={filled ? 640 : 0}
              style={{
                transition: "width 1150ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </clipPath>
        </defs>

        {[
          { y: 24, label: "100%" },
          { y: 64, label: "80%" },
          { y: 104, label: "60%" },
          { y: 144, label: "40%" },
          { y: 184, label: "20%" },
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
            stroke="#FF8A75"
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

export default function AdminDashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [opsOpen, setOpsOpen] = useState(true);
  const [chartAnimKey, setChartAnimKey] = useState(1);

  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [rules, setRules] = useState<RuleConfig>(DEFAULT_RULES);
  const [mentoringLogs, setMentoringLogs] = useState<
    Record<string, MentoringNote[]>
  >({
    "STU-1001": [
      {
        id: "m1",
        date: "Dec 18, 2026",
        note: "Had a quick chat after class. Student missed 2 weeks due to illness; shared lecture notes.",
      },
    ],
  });
  const [newNoteText, setNewNoteText] = useState("");

  const [search, setSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState<Priority | "ALL">("ALL");
  const [selectedStudent, setSelectedStudent] =
    useState<AnalyzedStudent | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [newId, setNewId] = useState("");
  const [newSubject, setNewSubject] = useState("Data Structures");
  const [newAttendance, setNewAttendance] = useState("72");
  const [newPrevMarks, setNewPrevMarks] = useState("70");
  const [newMarks, setNewMarks] = useState("64");
  const [newAssignments, setNewAssignments] = useState("70");

  useEffect(() => {
    setChartAnimKey((k) => k + 1);
  }, [activeTab, students.length]);

  const analyzed = useMemo(
    () => students.map((s) => evaluateStudent(s, rules)),
    [students, rules],
  );

  const filtered = useMemo(() => {
    return analyzed.filter((s) => {
      const q = search.toLowerCase();
      const matchesSearch =
        s.id.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.reasons.some((r) => r.toLowerCase().includes(q));
      const matchesPriority =
        filterPriority === "ALL" || s.priority === filterPriority;
      return matchesSearch && matchesPriority;
    });
  }, [analyzed, search, filterPriority]);

  const stats = useMemo(() => {
    const total = analyzed.length;
    const high = analyzed.filter(
      (s) => s.priority === "High Support Priority",
    ).length;
    const moderate = analyzed.filter(
      (s) => s.priority === "Moderate Support Priority",
    ).length;
    const low = analyzed.filter(
      (s) => s.priority === "Low Support Priority",
    ).length;
    const declining = analyzed.filter((s) => s.isDeclining).length;
    const avgAtt = total
      ? Math.round(analyzed.reduce((acc, s) => acc + s.attendance, 0) / total)
      : 0;
    const avgMarks = total
      ? Math.round(analyzed.reduce((acc, s) => acc + s.marks, 0) / total)
      : 0;
    return { total, high, moderate, low, declining, avgAtt, avgMarks };
  }, [analyzed]);

  const subjectAverages = useMemo(() => {
    const map: Record<
      string,
      { count: number; att: number; marks: number; high: number }
    > = {};
    for (const s of analyzed) {
      if (!map[s.subject])
        map[s.subject] = { count: 0, att: 0, marks: 0, high: 0 };
      map[s.subject].count += 1;
      map[s.subject].att += s.attendance;
      map[s.subject].marks += s.marks;
      if (s.priority === "High Support Priority") map[s.subject].high += 1;
    }
    return Object.entries(map).map(([subject, v]) => ({
      subject,
      count: v.count,
      high: v.high,
      avgAttendance: Math.round(v.att / v.count),
      avgMarks: Math.round(v.marks / v.count),
    }));
  }, [analyzed]);

  const trendPaths = useMemo(() => {
    const base = subjectAverages.slice(0, 4);
    const toY = (pct: number) =>
      Math.max(24, Math.min(184, 184 - (pct / 100) * 160));
    const ptsAtt = [
      base[0]?.avgAttendance ?? 68,
      base[1]?.avgAttendance ?? 76,
      base[2]?.avgAttendance ?? 72,
      stats.avgAtt || 74,
    ].map(toY);
    const ptsMarks = [
      base[0]?.avgMarks ?? 62,
      base[1]?.avgMarks ?? 70,
      base[2]?.avgMarks ?? 66,
      stats.avgMarks || 68,
    ].map(toY);

    const xs = [55, 225, 425, 620];
    const attCurve = `M ${xs[0]} ${ptsAtt[0]} C 140 ${ptsAtt[0] - 12}, 155 ${ptsAtt[1] + 10}, ${xs[1]} ${ptsAtt[1]} C 315 ${ptsAtt[1] - 18}, 345 ${ptsAtt[2] + 14}, ${xs[2]} ${ptsAtt[2]} C 510 ${ptsAtt[2] - 20}, 565 ${ptsAtt[3] + 8}, ${xs[3]} ${ptsAtt[3]}`;
    const marksCurve = `M ${xs[0]} ${ptsMarks[0]} C 145 ${ptsMarks[0] + 6}, 160 ${ptsMarks[1] - 8}, ${xs[1]} ${ptsMarks[1]} C 320 ${ptsMarks[1] + 10}, 355 ${ptsMarks[2] - 12}, ${xs[2]} ${ptsMarks[2]} C 520 ${ptsMarks[2] + 6}, 570 ${ptsMarks[3] - 4}, ${xs[3]} ${ptsMarks[3]}`;
    const areaFill = `${attCurve} L ${xs[3]} 184 L ${xs[0]} 184 Z`;
    return { attCurve, marksCurve, areaFill };
  }, [subjectAverages, stats.avgAtt, stats.avgMarks]);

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
      const pct = Math.round((item.count / total) * 100);
      const rawLen = (item.count / total) * C;
      const gap = item.count > 0 ? 6 : 0;
      const dashLen = Math.max(0, rawLen - gap);
      const seg = { ...item, pct, dashLen, offset };
      offset += rawLen;
      return seg;
    });
  }, [stats]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore in demo mode
    }
    localStorage.removeItem("melonpulse_role");
    localStorage.removeItem("melonpulse_demo");
    localStorage.removeItem("melonpulse_user");
    router.push("/login");
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const id = newId.trim() || `STU-${1000 + students.length + 1}`;
    const record: StudentRecord = {
      id,
      subject: newSubject.trim() || "General",
      attendance: Math.min(100, Math.max(0, Number(newAttendance) || 0)),
      prevMarks: Math.min(100, Math.max(0, Number(newPrevMarks) || 0)),
      marks: Math.min(100, Math.max(0, Number(newMarks) || 0)),
      assignments: Math.min(100, Math.max(0, Number(newAssignments) || 0)),
    };
    setStudents((prev) => [record, ...prev]);
    setNewId("");
    setShowAddModal(false);
    setUploadNotice(`Added student ${record.id} and checked their scores!`);
  };

  const handleAddMentoringNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !newNoteText.trim()) return;
    const note: MentoringNote = {
      id: String(Date.now()),
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      note: newNoteText.trim(),
    };
    setMentoringLogs((prev) => ({
      ...prev,
      [selectedStudent.id]: [note, ...(prev[selectedStudent.id] || [])],
    }));
    setNewNoteText("");
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      "student_id,subject,attendance,prev_marks,marks,assignments",
      "STU-2001,Data Structures,52,65,38,45",
      "STU-2002,Database Systems,70,68,62,74",
      "STU-2003,Operating Systems,93,85,88,96",
      "STU-2004,Computer Networks,63,70,49,58",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-students.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setUploadNotice(
          "Your CSV file needs a top header row and at least 1 student row.",
        );
        return;
      }

      const parsed: StudentRecord[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        if (cols.length < 4) continue;
        if (cols.length >= 6) {
          parsed.push({
            id: cols[0] || `STU-${2000 + i}`,
            subject: cols[1] || "General",
            attendance: Math.min(100, Math.max(0, Number(cols[2]) || 0)),
            prevMarks: Math.min(100, Math.max(0, Number(cols[3]) || 0)),
            marks: Math.min(100, Math.max(0, Number(cols[4]) || 0)),
            assignments: Math.min(100, Math.max(0, Number(cols[5]) || 0)),
          });
        } else if (cols.length === 5) {
          const m = Math.min(100, Math.max(0, Number(cols[3]) || 0));
          parsed.push({
            id: cols[0] || `STU-${2000 + i}`,
            subject: cols[1] || "General",
            attendance: Math.min(100, Math.max(0, Number(cols[2]) || 0)),
            prevMarks: m,
            marks: m,
            assignments: Math.min(100, Math.max(0, Number(cols[4]) || 0)),
          });
        } else {
          const m = Math.min(100, Math.max(0, Number(cols[2]) || 0));
          parsed.push({
            id: cols[0] || `STU-${2000 + i}`,
            subject: "General",
            attendance: Math.min(100, Math.max(0, Number(cols[1]) || 0)),
            prevMarks: m,
            marks: m,
            assignments: Math.min(100, Math.max(0, Number(cols[3]) || 0)),
          });
        }
      }

      if (parsed.length > 0) {
        setStudents(parsed);
        setUploadNotice(`Loaded ${parsed.length} students from ${file.name}!`);
      } else {
        setUploadNotice(
          "Could not read rows. Try downloading the Sample CSV to see the format.",
        );
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleDownloadReport = () => {
    const header =
      "Student_ID,Subject,Attendance_%,Old_Marks_%,New_Marks_%,Assignments_%,Priority,Why_Flagged,Suggested_Help";
    const rows = analyzed.map((s) =>
      [
        s.id,
        `"${s.subject}"`,
        s.attendance,
        s.prevMarks,
        s.marks,
        s.assignments,
        `"${s.priority}"`,
        `"${s.reasons.join("; ")}"`,
        `"${s.mentoringAction}"`,
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stride-student-help-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const t = {
    pageBg: isDark
      ? "bg-[#09090B] text-white"
      : "bg-[#F7F8FA] text-neutral-900",
    sidebarBg: isDark
      ? "bg-[#0E0E11] border-neutral-800/80"
      : "bg-white border-neutral-200",
    cardBg: isDark
      ? "bg-[#121215] border-neutral-800/90"
      : "bg-white border-neutral-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.03)]",
    subCardBg: isDark
      ? "bg-[#0B0B0D] border-neutral-800"
      : "bg-[#F9FAFB] border-neutral-200",
    activeNav: isDark
      ? "bg-[#1A1A1F] text-white border border-neutral-800 shadow-xs"
      : "bg-white text-neutral-900 border border-neutral-200 shadow-xs",
    idleNav: isDark
      ? "text-neutral-400 hover:text-white hover:bg-neutral-800/50"
      : "text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100",
    inputBg: isDark
      ? "bg-[#0B0B0D] border-neutral-800 text-white placeholder:text-neutral-600"
      : "bg-white border-neutral-200 text-neutral-900 placeholder:text-neutral-400",
    btnGhost: isDark
      ? "bg-[#16161A] hover:bg-[#1F1F25] border-neutral-800 text-neutral-200"
      : "bg-white hover:bg-neutral-50 border-neutral-200 text-neutral-700",
    mutedText: isDark ? "text-neutral-400" : "text-neutral-500",
    subtleText: isDark ? "text-neutral-500" : "text-neutral-400",
    tableHover: isDark ? "hover:bg-neutral-900/60" : "hover:bg-rose-50/40",
    divider: isDark ? "divide-neutral-800/80" : "divide-neutral-200/80",
    gridStroke: isDark ? "#232329" : "#EAECEF",
    barTrack: isDark ? "bg-neutral-800/80" : "bg-neutral-100",
  };

  const badgeStyle = (priority: Priority) => {
    if (priority === "High Support Priority") {
      return isDark
        ? "bg-[#E5252A]/15 text-[#ff6b5a] border-[#E5252A]/40"
        : "bg-rose-50 text-rose-700 border-rose-200";
    }
    if (priority === "Moderate Support Priority") {
      return isDark
        ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
        : "bg-amber-50 text-amber-700 border-amber-200";
    }
    return isDark
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";
  };

  const mobileTabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: "overview", label: "Home", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "rules", label: "Rules", icon: SlidersHorizontal },
    { id: "subjects", label: "Subjects", icon: BookOpen },
  ];

  return (
    <div
      className={`min-h-screen w-full flex transition-colors duration-200 ${t.pageBg}`}
    >
      {/* DESKTOP COLLAPSIBLE SIDEBAR */}
      <aside
        className={`hidden md:flex flex-col fixed inset-y-0 left-0 z-30 border-r transition-all duration-300 ${
          t.sidebarBg
        } ${sidebarCollapsed ? "w-[76px]" : "w-60"}`}
      >
        <div
          className={`flex items-center border-b border-inherit transition-all ${
            sidebarCollapsed
              ? "flex-col justify-center gap-2.5 py-3.5 px-2"
              : "h-16 px-4 justify-between"
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_0_16px_rgba(229,37,42,0.4)]">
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
            title={sidebarCollapsed ? "Open sidebar" : "Shrink sidebar"}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${t.btnGhost}`}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">
          <div>
            {!sidebarCollapsed && (
              <p
                className={`px-2.5 mb-2 text-[11px] font-medium ${t.subtleText}`}
              >
                Main
              </p>
            )}
            <div className="space-y-1">
              {[
                {
                  id: "overview" as TabId,
                  label: "Dashboard",
                  icon: LayoutDashboard,
                },
                {
                  id: "subjects" as TabId,
                  label: "By Subject",
                  icon: BarChart3,
                },
                {
                  id: "rules" as TabId,
                  label: "Simple Rules",
                  icon: SlidersHorizontal,
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                      active ? t.activeNav : t.idleNav
                    } ${sidebarCollapsed ? "justify-center" : ""}`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? "text-[#E5252A]" : ""}`}
                    />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setOpsOpen((o) => !o)}
                className={`w-full flex items-center justify-between px-2.5 mb-2 text-[11px] font-medium cursor-pointer ${t.subtleText}`}
              >
                <span>Quick Actions</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${opsOpen ? "" : "-rotate-90"}`}
                />
              </button>
            )}
            {(opsOpen || sidebarCollapsed) && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("students")}
                  title={sidebarCollapsed ? "All Students" : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                    activeTab === "students" ? t.activeNav : t.idleNav
                  } ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <Users
                    className={`w-4 h-4 shrink-0 ${
                      activeTab === "students" ? "text-[#E5252A]" : ""
                    }`}
                  />
                  {!sidebarCollapsed && <span>All Students</span>}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={sidebarCollapsed ? "Upload CSV" : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                    t.idleNav
                  } ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Upload CSV</span>}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  title={sidebarCollapsed ? "Add 1 Student" : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                    t.idleNav
                  } ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Add 1 Student</span>}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  title={sidebarCollapsed ? "Sample CSV" : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                    t.idleNav
                  } ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <FileDown className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Sample CSV</span>}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="px-3 pb-3 pt-2 border-t border-inherit space-y-1">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              t.idleNav
            } ${sidebarCollapsed ? "justify-center" : ""}`}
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
            onClick={() => setActiveTab("rules")}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              t.idleNav
            } ${sidebarCollapsed ? "justify-center" : ""}`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Edit Rules</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setFilterPriority("High Support Priority");
              setActiveTab("students");
            }}
            className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              t.idleNav
            } ${sidebarCollapsed ? "justify-center" : ""}`}
          >
            <Bell className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && (
              <span className="flex-1 text-left flex items-center justify-between">
                Needs Help
                {stats.high > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#E5252A]/20 text-[#E5252A] text-[10px] font-bold">
                    {stats.high}
                  </span>
                )}
              </span>
            )}
          </button>

          <div
            className={`mt-2 pt-2.5 border-t border-inherit flex items-center ${
              sidebarCollapsed ? "justify-center" : "justify-between px-1.5"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#E5252A]/20 border border-[#E5252A]/40 text-[#ff6b5a] flex items-center justify-center text-xs font-bold shrink-0">
                FA
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">
                    Teacher Admin
                  </p>
                  <span className="inline-block px-1.5 py-0.2 rounded bg-[#E5252A]/15 text-[#ff6b5a] text-[10px] font-semibold">
                    Helper Tool
                  </span>
                </div>
              )}
            </div>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                className="p-1.5 rounded-lg text-[#E5252A] hover:bg-[#E5252A]/10 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 pb-20 md:pb-8 ${
          sidebarCollapsed ? "md:ml-[76px]" : "md:ml-60"
        }`}
      >
        <header
          className={`sticky top-0 z-20 px-4 sm:px-7 py-3 md:pt-5 md:pb-4 flex items-center justify-between gap-2 backdrop-blur border-b md:border-b-0 transition-colors ${
            isDark
              ? "bg-[#09090B]/90 border-neutral-800/80 md:bg-transparent"
              : "bg-[#F7F8FA]/90 border-neutral-200/80 md:bg-transparent"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="md:hidden w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_0_12px_rgba(229,37,42,0.35)]"
            >
              S
            </Link>
            <div className="min-w-0">
              <h1 className="hidden md:block text-xl font-bold tracking-tight truncate">
                {activeTab === "overview"
                  ? "Student Help Dashboard"
                  : activeTab === "students"
                    ? "All Students"
                    : activeTab === "rules"
                      ? "Simple Sorting Rules"
                      : "Subjects Comparison"}
              </h1>
              <p className={`hidden md:block text-xs truncate ${t.mutedText}`}>
                Helper tool only · No real names used · Never gives automatic
                grades or punishments
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload CSV"
              className={`inline-flex items-center justify-center gap-1.5 w-9 h-9 md:w-auto md:h-auto md:px-3 md:py-2 rounded-lg border text-xs font-medium transition cursor-pointer ${t.btnGhost}`}
            >
              <Upload className="w-4 h-4 md:w-3.5 md:h-3.5 text-[#E5252A]" />
              <span className="hidden md:inline">Upload CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              aria-label="Add Student"
              className={`inline-flex items-center justify-center gap-1.5 w-9 h-9 md:w-auto md:h-auto md:px-3 md:py-2 rounded-lg border text-xs font-medium transition cursor-pointer ${t.btnGhost}`}
            >
              <Plus className="w-4 h-4 md:w-3.5 md:h-3.5 text-[#E5252A]" />
              <span className="hidden md:inline">Add Student</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadReport}
              aria-label="Download Report"
              className="inline-flex items-center justify-center gap-1.5 w-9 h-9 md:w-auto md:h-auto md:px-3.5 md:py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-xs font-semibold text-white transition cursor-pointer shadow-[0_4px_14px_rgba(229,37,42,0.3)]"
            >
              <span className="hidden md:inline">Download Report</span>
              <Download className="w-4 h-4 md:w-3.5 md:h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="Switch theme"
              className={`md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border cursor-pointer ${t.btnGhost}`}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-[#E5252A]" />
              )}
            </button>
          </div>
        </header>

        <main className="px-4 sm:px-7 space-y-5">
          {uploadNotice && (
            <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#E5252A]/10 border border-[#E5252A]/35 text-xs text-[#ff6b5a]">
              <span>{uploadNotice}</span>
              <button
                type="button"
                onClick={() => setUploadNotice(null)}
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TOP 4 COMPACT KPI CARDS */}
          {(activeTab === "overview" || activeTab === "students") && (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div
                className={`rounded-xl border p-4 flex flex-col justify-between ${t.cardBg}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${t.mutedText}`}>
                    Total Students
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                    Safe IDs
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <p className="text-2xl font-bold tracking-tight">
                    {stats.total}
                  </p>
                  <svg
                    viewBox="0 0 90 28"
                    className="w-20 h-7 overflow-visible"
                  >
                    <path
                      d="M2,22 Q22,18 42,14 T88,6"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray="120"
                      strokeDashoffset="0"
                    />
                  </svg>
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 flex flex-col justify-between ${t.cardBg}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${t.mutedText}`}>
                    Needs Help Now
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E5252A]/15 text-[#ff6b5a]">
                    High
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <p className="text-2xl font-bold tracking-tight text-[#E5252A]">
                    {stats.high}
                  </p>
                  <div className="flex items-end gap-1 h-7">
                    {[35, 55, 40, 75, 100].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`w-2 rounded-xs transition-all duration-700 ${
                          i === 4 ? "bg-[#E5252A]" : "bg-[#E5252A]/30"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 flex flex-col justify-between ${t.cardBg}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-xs bg-[#FF7A59]" />
                      <span className={t.mutedText}>Watch Closely</span>
                    </span>
                    <span className="font-bold">{stats.moderate}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-xs bg-emerald-400" />
                      <span className={t.mutedText}>Doing Fine</span>
                    </span>
                    <span className="font-bold">{stats.low}</span>
                  </div>
                </div>
                <p className={`mt-2 text-[10px] ${t.subtleText}`}>
                  Moderate vs. Low help
                </p>
              </div>

              <div
                className={`rounded-xl border p-4 flex flex-col justify-between ${t.cardBg}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium ${t.mutedText}`}>
                    Dropping Marks
                  </span>
                  <span className="text-[10px] font-semibold text-[#ff6b5a]">
                    -{rules.dropAlertPoints}%+
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <p className="text-2xl font-bold tracking-tight">
                    {stats.declining}
                  </p>
                  <span className={`text-[11px] ${t.subtleText}`}>
                    Students slipping
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* MIDDLE BENTO ROW: AUTO-SIZED ANIMATED TREND CHART + DONUT CHART */}
          {(activeTab === "overview" || activeTab === "subjects") && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div
                className={`lg:col-span-8 rounded-xl border p-5 flex flex-col justify-between min-w-0 ${t.cardBg}`}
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${t.btnGhost}`}
                    >
                      Replay Fill
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("subjects")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${t.btnGhost}`}
                    >
                      See Subjects <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <AutoFillTrendChart
                  gridStroke={t.gridStroke}
                  isDark={isDark}
                  attCurve={trendPaths.attCurve}
                  marksCurve={trendPaths.marksCurve}
                  areaFill={trendPaths.areaFill}
                  animKey={chartAnimKey}
                />

                <div className="mt-3 pt-4 border-t border-inherit space-y-4">
                  <div className="flex items-center justify-end gap-4 text-[11px]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#E5252A]" />
                      <span className={t.mutedText}>Attendance</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#FF8A75]" />
                      <span className={t.mutedText}>Exam Marks</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {subjectAverages.slice(0, 4).map((sub) => (
                      <div key={sub.subject}>
                        <p className={`text-[11px] truncate ${t.mutedText}`}>
                          {sub.subject}
                        </p>
                        <p className="text-base font-bold mt-0.5">
                          {sub.avgMarks}% avg
                        </p>
                        <p
                          className={`text-[10px] font-semibold ${
                            sub.high > 0 ? "text-[#E5252A]" : "text-emerald-400"
                          }`}
                        >
                          {sub.high > 0
                            ? `${sub.high} need help now`
                            : "Everyone on track"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 4 Cols: Donut Chart */}
              <div
                className={`lg:col-span-4 rounded-xl border p-5 flex flex-col justify-between min-w-0 ${t.cardBg}`}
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
                        stroke={t.gridStroke}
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
                          className="transition-all duration-1000 ease-out"
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-bold leading-none">
                        {stats.total}
                      </span>
                      <span className={`text-[11px] mt-1 ${t.mutedText}`}>
                        Students
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {donutSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className={t.mutedText}>{seg.label}</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">{seg.count}</span>
                        <span className={`w-8 text-right ${t.subtleText}`}>
                          {seg.pct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SUBJECT-WISE COMPARISON CARDS */}
          {activeTab === "subjects" && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjectAverages.map((sub) => (
                <div
                  key={sub.subject}
                  className={`rounded-xl border p-5 space-y-3 ${t.cardBg}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{sub.subject}</h3>
                    <span className={`text-xs ${t.mutedText}`}>
                      {sub.count} students
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={t.mutedText}>Average Attendance</span>
                        <span className="font-semibold">
                          {sub.avgAttendance}%
                        </span>
                      </div>
                      <div
                        className={`h-2 rounded-full overflow-hidden ${t.barTrack}`}
                      >
                        <div
                          className="h-full bg-[#E5252A] rounded-full transition-all duration-700"
                          style={{ width: `${sub.avgAttendance}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className={t.mutedText}>Average Exam Marks</span>
                        <span className="font-semibold">{sub.avgMarks}%</span>
                      </div>
                      <div
                        className={`h-2 rounded-full overflow-hidden ${t.barTrack}`}
                      >
                        <div
                          className="h-full bg-[#FF8A75] rounded-full transition-all duration-700"
                          style={{ width: `${sub.avgMarks}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* SIMPLE RULES TAB */}
          {activeTab === "rules" && (
            <section
              className={`rounded-xl border p-5 sm:p-6 space-y-5 ${t.cardBg}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">
                    How the Sorting Rules Work
                  </h2>
                  <p className={`text-xs mt-0.5 ${t.mutedText}`}>
                    Change any number below and every student updates right
                    away. No hidden math!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRules(DEFAULT_RULES)}
                  className="text-xs font-semibold text-[#E5252A] hover:underline cursor-pointer"
                >
                  Reset to Default
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className={`p-4 rounded-xl border border-[#E5252A]/35 space-y-3 ${t.subCardBg}`}
                >
                  <p className="text-xs font-semibold text-[#E5252A]">
                    Rule 1: Mark as &quot;High Support&quot; if ANY score is
                    below:
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        className={`block text-[11px] mb-1 ${t.mutedText}`}
                      >
                        Attendance %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rules.highAttendanceBelow}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            highAttendanceBelow: Number(e.target.value),
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-xs ${t.inputBg}`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-[11px] mb-1 ${t.mutedText}`}
                      >
                        Exam Marks %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rules.highMarksBelow}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            highMarksBelow: Number(e.target.value),
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-xs ${t.inputBg}`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-[11px] mb-1 ${t.mutedText}`}
                      >
                        Homework %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rules.highAssignmentsBelow}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            highAssignmentsBelow: Number(e.target.value),
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-xs ${t.inputBg}`}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-xl border border-amber-500/35 space-y-3 ${t.subCardBg}`}
                >
                  <p className="text-xs font-semibold text-amber-500">
                    Rule 2: Mark as &quot;Moderate Support&quot; if ANY score is
                    below:
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label
                        className={`block text-[11px] mb-1 ${t.mutedText}`}
                      >
                        Attendance %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rules.modAttendanceBelow}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            modAttendanceBelow: Number(e.target.value),
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-xs ${t.inputBg}`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-[11px] mb-1 ${t.mutedText}`}
                      >
                        Exam Marks %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rules.modMarksBelow}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            modMarksBelow: Number(e.target.value),
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-xs ${t.inputBg}`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-[11px] mb-1 ${t.mutedText}`}
                      >
                        Homework %
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rules.modAssignmentsBelow}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            modAssignmentsBelow: Number(e.target.value),
                          }))
                        }
                        className={`w-full px-2.5 py-2 rounded-lg border text-xs ${t.inputBg}`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* BOTTOM BENTO ROW: STUDENTS TABLE + SMART INSIGHTS */}
          {(activeTab === "overview" || activeTab === "students") && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div
                className={`${
                  activeTab === "students" ? "lg:col-span-12" : "lg:col-span-8"
                } rounded-xl border overflow-hidden min-w-0 ${t.cardBg}`}
              >
                <div className="p-4 sm:p-5 border-b border-inherit flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">
                      Student List ({filtered.length})
                    </h2>
                    <p className={`text-[11px] ${t.mutedText}`}>
                      Click any student to see why they were flagged and add
                      mentoring notes.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 sm:flex-initial">
                      <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search ID or subject..."
                        className={`w-full sm:w-44 pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none ${t.inputBg}`}
                      />
                    </div>

                    <select
                      value={filterPriority}
                      onChange={(e) =>
                        setFilterPriority(e.target.value as Priority | "ALL")
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none ${t.inputBg}`}
                    >
                      <option value="ALL">All Groups</option>
                      <option value="High Support Priority">
                        High Support
                      </option>
                      <option value="Moderate Support Priority">
                        Moderate Support
                      </option>
                      <option value="Low Support Priority">Low Support</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr
                        className={`border-b border-inherit text-[11px] ${t.subtleText}`}
                      >
                        <th className="py-3 px-4">Student ID</th>
                        <th className="py-3 px-3">Attendance</th>
                        <th className="py-3 px-3">Marks</th>
                        <th className="py-3 px-3">Homework</th>
                        <th className="py-3 px-3">Help Level</th>
                        <th className="py-3 px-3">Why?</th>
                        <th className="py-3 px-4 text-right">Open</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y text-xs ${t.divider}`}>
                      {filtered.map((student) => (
                        <tr
                          key={student.id}
                          onClick={() => setSelectedStudent(student)}
                          className={`transition cursor-pointer ${t.tableHover}`}
                        >
                          <td className="py-3 px-4">
                            <p className="font-semibold">{student.id}</p>
                            <p className={`text-[11px] ${t.subtleText}`}>
                              {student.subject}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-medium">
                            {student.attendance}%
                          </td>
                          <td className="py-3 px-3 font-medium">
                            <span>{student.marks}%</span>
                            {student.isDeclining && (
                              <span className="ml-1.5 text-[10px] font-semibold text-[#E5252A]">
                                ↓{student.dropAmount}%
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 font-medium">
                            {student.assignments}%
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${badgeStyle(
                                student.priority,
                              )}`}
                            >
                              {student.priority.replace(
                                " Support Priority",
                                "",
                              )}
                            </span>
                          </td>
                          <td
                            className={`py-3 px-3 max-w-[200px] truncate ${t.mutedText}`}
                          >
                            {student.reasons[0]}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedStudent(student);
                              }}
                              className="inline-flex items-center justify-center p-1.5 rounded-md text-[#E5252A] hover:bg-[#E5252A]/10 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {activeTab === "overview" && (
                <div
                  className={`lg:col-span-4 rounded-xl border p-5 flex flex-col justify-between space-y-4 min-w-0 ${t.cardBg}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">
                      Quick Tips for Teachers
                    </h2>
                    <span className="px-2 py-0.5 rounded-md bg-[#E5252A]/15 text-[#ff6b5a] text-[10px] font-semibold">
                      Live
                    </span>
                  </div>

                  <div className="space-y-3 flex-1">
                    <div
                      className={`p-3.5 rounded-xl border space-y-2 ${t.subCardBg}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#E5252A]/15 text-[#E5252A] flex items-center justify-center shrink-0">
                          <ShieldAlert className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">
                            Check on High-Need Students
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 leading-relaxed ${t.mutedText}`}
                          >
                            {stats.high} student(s) need help right now. Click
                            their row to log a mentoring note.
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setFilterPriority("High Support Priority");
                            setActiveTab("students");
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${t.btnGhost}`}
                        >
                          See List <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div
                      className={`p-3.5 rounded-xl border space-y-2 ${t.subCardBg}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                          <TrendingDown className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">
                            Dropping Marks Alert
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 leading-relaxed ${t.mutedText}`}
                          >
                            {stats.declining} student(s) dropped by{" "}
                            {rules.dropAlertPoints}% or more since their last
                            test.
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveTab("rules")}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${t.btnGhost}`}
                        >
                          Edit Rules <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t grid grid-cols-4 ${t.sidebarBg}`}
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition cursor-pointer ${
                active ? "text-[#E5252A]" : t.mutedText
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

      {/* INDIVIDUAL STUDENT MODAL + MENTORING NOTES */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border p-6 space-y-5 ${t.cardBg}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className={`text-xs ${t.mutedText}`}>
                  Student Report Card (No Real Name)
                </p>
                <h3 className="text-xl font-bold mt-0.5">
                  {selectedStudent.id}
                </h3>
                <p className={`text-xs ${t.mutedText}`}>
                  {selectedStudent.subject}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className={`p-1.5 rounded-lg border cursor-pointer ${t.btnGhost}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <span
              className={`inline-flex items-center px-3 py-1 rounded-md border text-xs font-semibold ${badgeStyle(
                selectedStudent.priority,
              )}`}
            >
              {selectedStudent.priority}
            </span>

            <div className="grid grid-cols-3 gap-3">
              <div className={`p-3 rounded-lg border ${t.subCardBg}`}>
                <p className={`text-[11px] ${t.mutedText}`}>Attendance</p>
                <p className="text-lg font-bold mt-1">
                  {selectedStudent.attendance}%
                </p>
              </div>
              <div className={`p-3 rounded-lg border ${t.subCardBg}`}>
                <p className={`text-[11px] ${t.mutedText}`}>
                  Marks (Old → New)
                </p>
                <p className="text-lg font-bold mt-1">
                  {selectedStudent.prevMarks}% → {selectedStudent.marks}%
                </p>
              </div>
              <div className={`p-3 rounded-lg border ${t.subCardBg}`}>
                <p className={`text-[11px] ${t.mutedText}`}>Homework</p>
                <p className="text-lg font-bold mt-1">
                  {selectedStudent.assignments}%
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold">
                Why they are in this group:
              </p>
              <ul
                className={`space-y-1.5 text-xs list-disc pl-5 ${t.mutedText}`}
              >
                {selectedStudent.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-lg bg-[#E5252A]/10 border border-[#E5252A]/30 space-y-1">
              <p className="text-xs font-semibold text-[#E5252A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Suggested Next Step
              </p>
              <p className="text-xs leading-relaxed">
                {selectedStudent.mentoringAction}
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-inherit">
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <MessageSquarePlus className="w-3.5 h-3.5 text-[#E5252A]" />
                Teacher Mentoring Notes
              </p>
              <form onSubmit={handleAddMentoringNote} className="flex gap-2">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Write a quick mentoring note..."
                  className={`flex-1 px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-xs font-semibold text-white cursor-pointer"
                >
                  Save
                </button>
              </form>

              <div className="space-y-2">
                {(mentoringLogs[selectedStudent.id] || []).map((entry) => (
                  <div
                    key={entry.id}
                    className={`p-3 rounded-lg border text-xs ${t.subCardBg}`}
                  >
                    <p className={`text-[10px] mb-1 ${t.subtleText}`}>
                      {entry.date}
                    </p>
                    <p>{entry.note}</p>
                  </div>
                ))}
                {(mentoringLogs[selectedStudent.id] || []).length === 0 && (
                  <p className={`text-xs ${t.subtleText}`}>
                    No mentoring notes saved yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL ENTRY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-xl border p-6 space-y-4 ${t.cardBg}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#E5252A]" />
                Add 1 Student
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleManualAdd} className="space-y-3.5">
              <div>
                <label className={`block text-xs mb-1 ${t.mutedText}`}>
                  Student ID (No Real Name)
                </label>
                <input
                  type="text"
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  placeholder={`STU-${1000 + students.length + 1}`}
                  className={`w-full px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                />
              </div>
              <div>
                <label className={`block text-xs mb-1 ${t.mutedText}`}>
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs mb-1 ${t.mutedText}`}>
                    Attendance %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={newAttendance}
                    onChange={(e) => setNewAttendance(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${t.mutedText}`}>
                    Homework %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={newAssignments}
                    onChange={(e) => setNewAssignments(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${t.mutedText}`}>
                    Old Marks %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={newPrevMarks}
                    onChange={(e) => setNewPrevMarks(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs mb-1 ${t.mutedText}`}>
                    New Marks %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={newMarks}
                    onChange={(e) => setNewMarks(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border text-xs ${t.inputBg}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-xs font-semibold text-white transition cursor-pointer"
              >
                Check &amp; Add Student
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
