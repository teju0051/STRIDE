"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import {
  LayoutGrid,
  SlidersHorizontal,
  Users,
  ShieldCheck,
  BarChart3,
  FileDown,
  Settings,
  Search,
  Bell,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
} from "lucide-react";
import MelonLoader from "@/app/components/ui/MelonLoader";
import { RuleConfig, StudentRecord } from "@/types";
import { DEFAULT_RULES, classifyAllStudents } from "@/lib/ruleEngine";
import { INITIAL_STUDENTS, STORAGE_KEYS } from "@/lib/mockData";

type AdminNavTab =
  | "overview"
  | "rule-engine"
  | "students"
  | "audit"
  | "settings";

type AdminTheme = "light" | "dark";

const THEME_KEY = "melonpulse_admin_theme_v1";

const SIDEBAR_ITEMS: {
  id: AdminNavTab;
  label: string;
  loadingLabel: string;
  icon: React.ElementType;
}[] = [
  {
    id: "overview",
    label: "Dashboard",
    loadingLabel: "Loading Dashboard",
    icon: LayoutGrid,
  },
  {
    id: "rule-engine",
    label: "Rule Engine",
    loadingLabel: "Calibrating Rule Engine",
    icon: SlidersHorizontal,
  },
  {
    id: "students",
    label: "Students",
    loadingLabel: "Loading Student Records",
    icon: Users,
  },
  {
    id: "audit",
    label: "Rule Audit",
    loadingLabel: "Verifying IF-THEN Audit",
    icon: ShieldCheck,
  },
  {
    id: "settings",
    label: "Settings",
    loadingLabel: "Loading System Settings",
    icon: Settings,
  },
];

export default function AdminPortalPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminNavTab>("overview");
  const [isSectionLoading, setIsSectionLoading] = useState(false);
  const [sectionLoadingLabel, setSectionLoadingLabel] =
    useState("Loading Dashboard");
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<AdminTheme>("light");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [savedRules, setSavedRules] = useState<RuleConfig>(DEFAULT_RULES);
  const [draftRules, setDraftRules] = useState<RuleConfig>(DEFAULT_RULES);

  // Settings toggles (working local state)
  const [anonymizeIds, setAnonymizeIds] = useState(true);
  const [requireManualApproval, setRequireManualApproval] = useState(true);
  const [cohortScope, setCohortScope] = useState(
    "All Cohorts (CS-101 & CS-102)",
  );

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY) as AdminTheme | null;
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
      }
      const rawStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      if (rawStudents) {
        const parsed = JSON.parse(rawStudents) as StudentRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setStudents(parsed);
        }
      }
      const rawRules = localStorage.getItem(STORAGE_KEYS.RULES);
      if (rawRules) {
        const parsedRules = JSON.parse(rawRules) as RuleConfig;
        setSavedRules(parsedRules);
        setDraftRules(parsedRules);
      }
    } catch {
      // Fallback to defaults
    }

    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  const isDark = theme === "dark";

  const handleSelectTab = (tabId: AdminNavTab) => {
    const meta = SIDEBAR_ITEMS.find((i) => i.id === tabId);
    if (navTimerRef.current) clearTimeout(navTimerRef.current);

    setActiveTab(tabId);
    setSectionLoadingLabel(meta?.loadingLabel ?? "Loading Section");
    setIsSectionLoading(true);

    // 1.2s centered Watermelon UI loading transition per section
    navTimerRef.current = setTimeout(() => {
      setIsSectionLoading(false);
    }, 1200);
  };

  const toggleTheme = () => {
    const next: AdminTheme = isDark ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const previewClassified = useMemo(
    () => classifyAllStudents(students, draftRules),
    [students, draftRules],
  );

  const activeClassified = useMemo(
    () => classifyAllStudents(students, savedRules),
    [students, savedRules],
  );

  const counts = useMemo(() => {
    const high = previewClassified.filter((s) => s.priority === "High").length;
    const moderate = previewClassified.filter(
      (s) => s.priority === "Moderate",
    ).length;
    const low = previewClassified.filter((s) => s.priority === "Low").length;
    return { total: previewClassified.length, high, moderate, low };
  }, [previewClassified]);

  const changedStudentsCount = useMemo(() => {
    const activeMap = new Map(activeClassified.map((s) => [s.id, s.priority]));
    return previewClassified.filter((s) => activeMap.get(s.id) !== s.priority)
      .length;
  }, [activeClassified, previewClassified]);

  const pieData = [
    { name: "High Priority", value: counts.high, color: "#FF4D6D" },
    { name: "Moderate Priority", value: counts.moderate, color: "#F59E0B" },
    { name: "Low Priority", value: counts.low, color: "#10B981" },
  ];

  const handleApplyRules = () => {
    const nextRules: RuleConfig = {
      ...draftRules,
      updatedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      updatedBy: "Admin (Demo)",
    };
    setSavedRules(nextRules);
    setDraftRules(nextRules);
    try {
      localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(nextRules));
    } catch {
      // Ignore storage errors
    }
    showToast(`Rules ${nextRules.version} applied and recalculated.`);
  };

  const handleResetRules = () => {
    setDraftRules(DEFAULT_RULES);
    setSavedRules(DEFAULT_RULES);
    try {
      localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(DEFAULT_RULES));
    } catch {
      // Ignore storage errors
    }
    showToast("Reset classification thresholds to defaults.");
  };

  const handleExportAuditCsv = () => {
    const header =
      "StudentID,Cohort,Attendance%,ExamMarks%,Assignments%,Priority,RiskScore,Reasons\n";
    const rows = previewClassified
      .map(
        (s) =>
          `${s.id},${s.cohort},${s.attendance},${s.examMarks},${s.assignmentCompletion},${s.priority},${s.riskScore},"${s.reasons.join("; ")}"`,
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "melonpulse_admin_audit.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded classification audit CSV.");
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return previewClassified;
    return previewClassified.filter(
      (s) =>
        s.id.toLowerCase().includes(q) ||
        s.cohort.toLowerCase().includes(q) ||
        s.priority.toLowerCase().includes(q) ||
        s.reasons.some((r) => r.toLowerCase().includes(q)),
    );
  }, [previewClassified, searchQuery]);

  const pct = (n: number) =>
    counts.total ? `${((n / counts.total) * 100).toFixed(1)}%` : "0.0%";

  const surfaceClass = isDark
    ? "bg-[#111113] border-white/10 text-white"
    : "bg-white border-slate-200 text-slate-900";

  const mutedText = isDark ? "text-neutral-400" : "text-slate-500";

  const renderRuleEngineCard = () => (
    <section
      className={`rounded-2xl border p-6 flex flex-col justify-between ${surfaceClass}`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold">Live Rule Engine Configurator</h2>
            <p className={`text-xs ${mutedText}`}>
              Adjust thresholds to re-classify anonymized student records
            </p>
          </div>
          {changedStudentsCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-500">
              <AlertTriangle className="w-3.5 h-3.5" />
              {changedStudentsCount} tier shift
              {changedStudentsCount > 1 ? "s" : ""} pending
            </span>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold">
                High-Risk Attendance Threshold
              </span>
              <span
                className={`font-mono font-bold px-2.5 py-0.5 rounded-md ${
                  isDark
                    ? "bg-white/10 text-white"
                    : "bg-slate-100 text-slate-900"
                }`}
              >
                {draftRules.highAttendanceCutoff}%
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={85}
              value={draftRules.highAttendanceCutoff}
              onChange={(e) =>
                setDraftRules((prev) => ({
                  ...prev,
                  highAttendanceCutoff: Number(e.target.value),
                }))
              }
              className="w-full accent-[#FF4D6D] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold">Exam Marks Cutoff</span>
              <span
                className={`font-mono font-bold px-2.5 py-0.5 rounded-md ${
                  isDark
                    ? "bg-white/10 text-white"
                    : "bg-slate-100 text-slate-900"
                }`}
              >
                {draftRules.highMarksCutoff}%
              </span>
            </div>
            <input
              type="range"
              min={25}
              max={75}
              value={draftRules.highMarksCutoff}
              onChange={(e) =>
                setDraftRules((prev) => ({
                  ...prev,
                  highMarksCutoff: Number(e.target.value),
                }))
              }
              className="w-full accent-[#10B981] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold">
                Assignment Completion Cutoff
              </span>
              <span
                className={`font-mono font-bold px-2.5 py-0.5 rounded-md ${
                  isDark
                    ? "bg-white/10 text-white"
                    : "bg-slate-100 text-slate-900"
                }`}
              >
                {draftRules.highAssignmentCutoff}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={85}
              value={draftRules.highAssignmentCutoff}
              onChange={(e) =>
                setDraftRules((prev) => ({
                  ...prev,
                  highAssignmentCutoff: Number(e.target.value),
                }))
              }
              className="w-full accent-[#FF4D6D] cursor-pointer"
            />
          </div>

          <div
            className={`flex items-center justify-between p-4 rounded-xl border ${
              isDark
                ? "bg-white/[0.04] border-white/10"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div>
              <p className="text-sm font-semibold">
                Flag Declining 3-Test Trend
              </p>
              <p className={`text-xs ${mutedText}`}>
                Detect continuous drops across recent assessments
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDraftRules((prev) => ({
                  ...prev,
                  flagDecliningTrend: !prev.flagDecliningTrend,
                }))
              }
              className={`w-12 h-6 rounded-full p-0.5 flex items-center transition-colors cursor-pointer ${
                draftRules.flagDecliningTrend
                  ? "bg-[#10B981] justify-end"
                  : "bg-slate-400 justify-start"
              }`}
              aria-label="Toggle declining trend detection"
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </button>
          </div>
        </div>
      </div>

      <div
        className={`mt-7 pt-5 border-t flex flex-wrap items-center justify-between gap-3 ${
          isDark ? "border-white/10" : "border-slate-100"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleApplyRules}
            className="px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-semibold transition cursor-pointer"
          >
            Apply &amp; Recalculate
          </button>
          <button
            type="button"
            onClick={handleResetRules}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
              isDark
                ? "border-white/15 text-neutral-200 hover:bg-white/5"
                : "border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
        <p className={`text-[11px] ${mutedText}`}>
          Updated {savedRules.updatedAt} • {savedRules.version}
        </p>
      </div>
    </section>
  );

  const renderStudentsTable = () => (
    <section className={`rounded-2xl border overflow-hidden ${surfaceClass}`}>
      <div
        className={`px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${
          isDark ? "border-white/10" : "border-slate-100"
        }`}
      >
        <div>
          <h2 className="text-base font-bold">
            Student Records ({filteredStudents.length})
          </h2>
          <p className={`text-xs ${mutedText}`}>
            Explains why each record maps to its current support tier
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportAuditCsv}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
            isDark
              ? "border-white/15 hover:bg-white/5 text-neutral-200"
              : "border-slate-200 hover:bg-slate-50 text-slate-700"
          }`}
        >
          <FileDown className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead
            className={`uppercase tracking-wider text-[11px] ${
              isDark
                ? "bg-white/[0.03] text-neutral-400"
                : "bg-slate-50 text-slate-500"
            }`}
          >
            <tr>
              <th className="px-6 py-3">Student ID</th>
              <th className="px-4 py-3">Attendance</th>
              <th className="px-4 py-3">Marks</th>
              <th className="px-4 py-3">Assignments</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-6 py-3">Assigned Reason</th>
            </tr>
          </thead>
          <tbody
            className={`divide-y ${isDark ? "divide-white/10" : "divide-slate-100"}`}
          >
            {filteredStudents.map((s) => (
              <tr
                key={s.id}
                className={
                  isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50/70"
                }
              >
                <td className="px-6 py-3.5 font-semibold">{s.id}</td>
                <td className="px-4 py-3.5">{s.attendance}%</td>
                <td className="px-4 py-3.5">{s.examMarks}%</td>
                <td className="px-4 py-3.5">{s.assignmentCompletion}%</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      s.priority === "High"
                        ? "bg-[#FF4D6D]/15 text-[#FF4D6D]"
                        : s.priority === "Moderate"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-[#10B981]/15 text-[#10B981]"
                    }`}
                  >
                    {s.priority} Support
                  </span>
                </td>
                <td className={`px-6 py-3.5 ${mutedText}`}>
                  {s.reasons.join(" • ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderAuditCard = () => (
    <section className={`rounded-2xl border p-6 ${surfaceClass}`}>
      <h2 className="text-base font-bold">IF-THEN Rule Audit Summary</h2>
      <p className={`text-xs mb-4 ${mutedText}`}>
        Active algorithmic classification logic (decision-support only)
      </p>

      <div className="space-y-2.5 text-xs">
        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl ${
            isDark ? "bg-white/[0.04]" : "bg-slate-50"
          }`}
        >
          <span className="font-mono text-[11px]">
            IF Attendance &lt; {draftRules.highAttendanceCutoff}% OR Marks &lt;{" "}
            {draftRules.highMarksCutoff}%
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#FF4D6D]/15 text-[#FF4D6D] font-semibold">
            High Support
          </span>
        </div>

        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl ${
            isDark ? "bg-white/[0.04]" : "bg-slate-50"
          }`}
        >
          <span className="font-mono text-[11px]">
            IF Attendance &lt; {draftRules.moderateAttendanceCutoff}% OR
            Declining Trend
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-semibold">
            Moderate
          </span>
        </div>

        <div
          className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl ${
            isDark ? "bg-white/[0.04]" : "bg-slate-50"
          }`}
        >
          <span className="font-mono text-[11px]">ELSE Benchmarks Met</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] font-semibold">
            Low Priority
          </span>
        </div>
      </div>
    </section>
  );

  return (
    <div
      className={`h-screen w-full overflow-hidden flex flex-col lg:flex-row transition-colors duration-200 ${
        isDark ? "bg-[#09090B] text-white" : "bg-[#F8FAFC] text-slate-900"
      }`}
    >
      {/* ================================================================ */}
      {/* DESKTOP STICKY COLLAPSIBLE SIDEBAR                               */}
      {/* ================================================================ */}
      <aside
        className={`hidden lg:flex h-screen shrink-0 flex-col justify-between border-r transition-all duration-200 ${
          sidebarCollapsed ? "w-[76px]" : "w-64"
        } ${isDark ? "bg-[#111113] border-white/10" : "bg-white border-slate-200"}`}
      >
        <div className="flex flex-col min-h-0">
          {/* Brand + Collapse Button (Zero Overlap) */}
          <div
            className={`h-16 px-3.5 border-b flex items-center ${
              sidebarCollapsed ? "justify-center" : "justify-between gap-2"
            } ${isDark ? "border-white/10" : "border-slate-100"}`}
          >
            {!sidebarCollapsed && (
              <Link href="/" className="flex items-center gap-2.5 min-w-0">
                <span
                  className="text-xl shrink-0 leading-none"
                  aria-hidden="true"
                >
                  🍉
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold tracking-tight truncate leading-tight">
                    STRIDE Edu
                  </p>
                  <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#FF4D6D]/15 text-[#FF4D6D]">
                    ADMIN
                  </span>
                </div>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition cursor-pointer ${
                isDark
                  ? "text-neutral-300 hover:text-white hover:bg-white/10"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-2.5 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3.5"
                  } py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? "bg-[#FF4D6D]/15 text-[#FF4D6D] font-semibold"
                      : isDark
                        ? "text-neutral-400 hover:bg-white/5 hover:text-white"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>
              );
            })}

            <div
              className={`pt-3 mt-3 border-t space-y-1 ${
                isDark ? "border-white/10" : "border-slate-100"
              }`}
            >
              <button
                type="button"
                onClick={handleExportAuditCsv}
                title={sidebarCollapsed ? "Export CSV" : undefined}
                className={`w-full flex items-center ${
                  sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3.5"
                } py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  isDark
                    ? "text-neutral-400 hover:bg-white/5 hover:text-white"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <FileDown className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && (
                  <span className="truncate">Export CSV</span>
                )}
              </button>
            </div>
          </nav>
        </div>

        {/* Aligned Bottom Rail: Theme Toggle + Avatar + Logout */}
        <div
          className={`p-3 border-t flex flex-col gap-2 ${
            sidebarCollapsed ? "items-center" : "items-stretch"
          } ${isDark ? "border-white/10" : "border-slate-100"}`}
        >
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Switch to White Theme" : "Switch to Black Theme"}
            className={`flex items-center ${
              sidebarCollapsed
                ? "w-10 h-10 justify-center"
                : "w-full justify-between px-3 py-2"
            } rounded-xl border text-xs font-semibold transition cursor-pointer ${
              isDark
                ? "border-white/15 bg-white/[0.04] text-neutral-200 hover:bg-white/10"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 shrink-0" />
              )}
              {!sidebarCollapsed && (isDark ? "White Theme" : "Black Theme")}
            </span>
          </button>

          <div
            className={`flex items-center ${
              sidebarCollapsed
                ? "flex-col gap-2"
                : "justify-between gap-2 px-1 pt-1"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-xs font-bold text-[#10B981] shrink-0">
                A
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">Admin</p>
                  <p className={`text-[10px] truncate ${mutedText}`}>
                    Demo Role
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => router.push("/login")}
              title="Sign out"
              aria-label="Sign out"
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition cursor-pointer ${
                isDark
                  ? "text-neutral-400 hover:text-white hover:bg-white/10"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ================================================================ */}
      {/* RIGHT PANE: STICKY HEADER + SCROLLABLE MIDDLE BODY               */}
      {/* ================================================================ */}
      <div className="flex-1 min-w-0 h-screen flex flex-col overflow-hidden">
        {/* Sticky Top Header */}
        <header
          className={`h-16 shrink-0 z-20 border-b px-5 sm:px-8 flex items-center justify-between gap-4 ${
            isDark
              ? "bg-[#111113]/95 border-white/10 backdrop-blur"
              : "bg-white/95 border-slate-200 backdrop-blur"
          }`}
        >
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="lg:hidden text-xl shrink-0" aria-hidden="true">
              🍉
            </span>
            <div className="min-w-0">
              <p className="text-base sm:text-lg font-bold tracking-tight truncate leading-tight">
                Welcome back, Admin
              </p>
              <p className={`text-[11px] truncate ${mutedText}`}>
                Role: Admin (Demo) • Live records will reflect your real account
                once connected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, cohort..."
                className={`pl-9 pr-3.5 py-2 text-xs rounded-xl border focus:outline-none focus:border-[#FF4D6D] w-52 ${
                  isDark
                    ? "bg-white/[0.05] border-white/10 text-white placeholder:text-neutral-500"
                    : "bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400"
                }`}
              />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className={`lg:hidden w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                isDark
                  ? "border-white/15 text-amber-300"
                  : "border-slate-200 text-slate-700"
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => showToast("Rule engine status: healthy.")}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                isDark
                  ? "border-white/15 text-neutral-300 hover:bg-white/5"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Middle Workspace */}
        <main className="relative flex-1 overflow-y-auto p-5 sm:p-8 pb-24 lg:pb-8 space-y-6">
          {toast && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-xs font-medium text-[#10B981]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {isSectionLoading ? (
            <div className="min-h-[65vh] flex items-center justify-center">
              <MelonLoader
                label={sectionLoadingLabel}
                sublabel="Anonymized decision-support telemetry"
                theme={theme}
              />
            </div>
          ) : (
            <>
              {/* TAB 1: DASHBOARD (OVERVIEW ONLY) */}
              {activeTab === "overview" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div
                      className={`rounded-2xl border border-t-4 border-t-slate-400 p-5 ${surfaceClass}`}
                    >
                      <p className={`text-xs font-semibold ${mutedText}`}>
                        Total Students
                      </p>
                      <p className="mt-2 text-3xl font-bold">{counts.total}</p>
                      <p className={`mt-1 text-xs ${mutedText}`}>
                        Anonymized Active Records
                      </p>
                    </div>

                    <div
                      className={`rounded-2xl border border-t-4 border-t-[#FF4D6D] p-5 ${surfaceClass}`}
                    >
                      <p className={`text-xs font-semibold ${mutedText}`}>
                        High Support
                      </p>
                      <p className="mt-2 text-3xl font-bold text-[#FF4D6D]">
                        {counts.high}
                      </p>
                      <p className={`mt-1 text-xs ${mutedText}`}>
                        {pct(counts.high)} of total
                      </p>
                    </div>

                    <div
                      className={`rounded-2xl border border-t-4 border-t-amber-500 p-5 ${surfaceClass}`}
                    >
                      <p className={`text-xs font-semibold ${mutedText}`}>
                        Moderate Support
                      </p>
                      <p className="mt-2 text-3xl font-bold text-amber-500">
                        {counts.moderate}
                      </p>
                      <p className={`mt-1 text-xs ${mutedText}`}>
                        {pct(counts.moderate)} of total
                      </p>
                    </div>

                    <div
                      className={`rounded-2xl border border-t-4 border-t-[#10B981] p-5 ${surfaceClass}`}
                    >
                      <p className={`text-xs font-semibold ${mutedText}`}>
                        Low Priority
                      </p>
                      <p className="mt-2 text-3xl font-bold text-[#10B981]">
                        {counts.low}
                      </p>
                      <p className={`mt-1 text-xs ${mutedText}`}>
                        {pct(counts.low)} of total
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    <section
                      className={`xl:col-span-7 rounded-2xl border p-6 ${surfaceClass}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-bold">
                          Priority Distribution
                        </h2>
                        <BarChart3 className={`w-4 h-4 ${mutedText}`} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
                        <div className="relative h-52 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={pieData}
                                dataKey="value"
                                nameKey="name"
                                innerRadius={56}
                                outerRadius={82}
                                paddingAngle={3}
                              >
                                {pieData.map((entry) => (
                                  <Cell key={entry.name} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-2xl font-bold">
                              {counts.total}
                            </span>
                            <span className={`text-[11px] ${mutedText}`}>
                              Students
                            </span>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {pieData.map((item) => (
                            <div
                              key={item.name}
                              className="flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: item.color }}
                                />
                                <span className="font-semibold">
                                  {item.name}
                                </span>
                              </div>
                              <span className="font-bold">
                                {item.value} ({pct(item.value)})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>

                    <div className="xl:col-span-5">{renderAuditCard()}</div>
                  </div>
                </>
              )}

              {/* TAB 2: RULE ENGINE ONLY */}
              {activeTab === "rule-engine" && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  <div className="xl:col-span-7">{renderRuleEngineCard()}</div>
                  <div className="xl:col-span-5">{renderAuditCard()}</div>
                </div>
              )}

              {/* TAB 3: STUDENTS ONLY */}
              {activeTab === "students" && renderStudentsTable()}

              {/* TAB 4: RULE AUDIT ONLY */}
              {activeTab === "audit" && (
                <div className="space-y-6">
                  {renderAuditCard()}
                  <div className="flex items-center gap-2.5 px-5 py-3.5 rounded-2xl bg-[#10B981]/12 border border-[#10B981]/30 text-xs font-medium text-[#10B981]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      Decision-Support Tool Only — Anonymized Student Records,
                      No Automated Academic Decisions or Penalties.
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 5: SETTINGS ONLY */}
              {activeTab === "settings" && (
                <section
                  className={`rounded-2xl border p-6 max-w-2xl space-y-5 ${surfaceClass}`}
                >
                  <div>
                    <h2 className="text-lg font-bold">System Settings</h2>
                    <p className={`text-xs ${mutedText}`}>
                      Demo preferences — connect Firebase to persist across
                      devices
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">
                      Active Cohort Scope
                    </label>
                    <select
                      value={cohortScope}
                      onChange={(e) => setCohortScope(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${
                        isDark
                          ? "bg-white/[0.05] border-white/15 text-white"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <option>All Cohorts (CS-101 &amp; CS-102)</option>
                      <option>CS-101 Only</option>
                      <option>CS-102 Only</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <p className="text-sm font-semibold">
                        Anonymize Student Identifiers
                      </p>
                      <p className={`text-xs ${mutedText}`}>
                        Mask names and display STU-XXX IDs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnonymizeIds((v) => !v)}
                      className={`w-12 h-6 rounded-full p-0.5 flex items-center cursor-pointer ${
                        anonymizeIds
                          ? "bg-[#10B981] justify-end"
                          : "bg-slate-400 justify-start"
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">
                        Require Faculty Approval for Actions
                      </p>
                      <p className={`text-xs ${mutedText}`}>
                        Prevent automated academic decisions
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRequireManualApproval((v) => !v)}
                      className={`w-12 h-6 rounded-full p-0.5 flex items-center cursor-pointer ${
                        requireManualApproval
                          ? "bg-[#10B981] justify-end"
                          : "bg-slate-400 justify-start"
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => showToast("Admin settings saved locally.")}
                    className="px-5 py-2.5 rounded-xl bg-[#FF4D6D] hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Preferences
                  </button>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {/* ================================================================ */}
      {/* MOBILE BOTTOM ICON DOCK (INSTAGRAM-STYLE FULL ROW)               */}
      {/* ================================================================ */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-2 flex items-center justify-around ${
          isDark
            ? "bg-[#111113]/95 border-white/10 backdrop-blur"
            : "bg-white/95 border-slate-200 backdrop-blur"
        }`}
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              aria-label={item.label}
              className={`p-2.5 rounded-xl transition cursor-pointer ${
                isActive
                  ? "bg-[#FF4D6D]/15 text-[#FF4D6D]"
                  : isDark
                    ? "text-neutral-400"
                    : "text-slate-500"
              }`}
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleExportAuditCsv}
          aria-label="Export CSV"
          className={`p-2.5 rounded-xl cursor-pointer ${
            isDark ? "text-neutral-400" : "text-slate-500"
          }`}
        >
          <FileDown className="w-5 h-5" />
        </button>
      </nav>
    </div>
  );
}
