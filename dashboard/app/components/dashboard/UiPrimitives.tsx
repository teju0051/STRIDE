"use client";

import React from "react";
import {
  AlertCircle,
  Loader2,
  X,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { ClassifiedStudent, SupportPriority } from "@/types";
import { useDashboardTheme } from "./ThemeContext";

export function PriorityBadge({
  priority,
  full = false,
}: {
  priority: SupportPriority;
  full?: boolean;
}) {
  const { isDark } = useDashboardTheme();

  const styles =
    priority === "High"
      ? isDark
        ? "bg-[#E5252A]/15 text-[#ff7066] border-[#E5252A]/35"
        : "bg-rose-50 text-rose-700 border-rose-200"
      : priority === "Moderate"
        ? isDark
          ? "bg-amber-500/15 text-amber-300 border-amber-500/35"
          : "bg-amber-50 text-amber-700 border-amber-200"
        : isDark
          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
          : "bg-emerald-50 text-emerald-700 border-emerald-200";

  const dotColor =
    priority === "High"
      ? "bg-[#E5252A]"
      : priority === "Moderate"
        ? "bg-amber-400"
        : "bg-emerald-500";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      {full ? `${priority} Support Priority` : `${priority} Priority`}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = "default",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ElementType;
  accent?: "default" | "red" | "amber" | "green" | "blue" | "indigo";
}) {
  const { isDark, t } = useDashboardTheme();

  const iconStyles: Record<string, string> = {
    default: isDark
      ? "bg-white/[0.06] text-white border-white/[0.08]"
      : "bg-slate-100 text-slate-700 border-slate-200",
    red: isDark
      ? "bg-[#E5252A]/15 text-[#ff6b5a] border-[#E5252A]/30"
      : "bg-rose-50 text-rose-600 border-rose-200",
    amber: isDark
      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
      : "bg-amber-50 text-amber-600 border-amber-200",
    green: isDark
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : "bg-emerald-50 text-emerald-600 border-emerald-200",
    blue: isDark
      ? "bg-blue-500/15 text-blue-300 border-blue-500/30"
      : "bg-blue-50 text-blue-600 border-blue-200",
    indigo: isDark
      ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
      : "bg-indigo-50 text-indigo-600 border-indigo-200",
  };

  return (
    <div
      className={`rounded-2xl border p-5 transition hover:-translate-y-0.5 ${t.cardBg}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-medium truncate ${t.mutedText}`}>
            {label}
          </p>
          <p className={`mt-2 text-2xl sm:text-[26px] font-bold tracking-tight ${t.heading}`}>
            {value}
          </p>
          {sublabel && (
            <p className={`mt-1 text-[11px] truncate ${t.subtleText}`}>
              {sublabel}
            </p>
          )}
        </div>
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconStyles[accent]}`}
        >
          <Icon className="w-4.5 h-4.5" />
        </div>
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  color,
  height = "h-2",
}: {
  value: number;
  color?: string;
  height?: string;
}) {
  const { t } = useDashboardTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const autoColor =
    color ||
    (clamped >= 75
      ? "bg-emerald-500"
      : clamped >= 60
        ? "bg-amber-400"
        : "bg-[#E5252A]");
  return (
    <div className={`w-full rounded-full overflow-hidden ${height} ${t.barTrack}`}>
      <div
        className={`${height} rounded-full transition-all duration-500 ${autoColor}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useDashboardTheme();
  return (
    <div className={`rounded-2xl border p-5 sm:p-6 ${t.cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h3 className={`text-sm font-semibold tracking-tight ${t.heading}`}>
            {title}
          </h3>
          {subtitle && (
            <p className={`mt-0.5 text-xs ${t.mutedText}`}>{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const { t } = useDashboardTheme();
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h1 className={`text-xl sm:text-2xl font-bold tracking-tight ${t.heading}`}>
          {title}
        </h1>
        <p className={`mt-1 text-xs sm:text-sm ${t.mutedText}`}>{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading academic data..." }: { label?: string }) {
  const { t } = useDashboardTheme();
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <Loader2 className="w-7 h-7 animate-spin text-[#E5252A]" />
      <p className={`text-xs font-medium ${t.mutedText}`}>{label}</p>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { isDark } = useDashboardTheme();
  return (
    <div
      className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3 ${
        isDark
          ? "bg-[#E5252A]/10 border-[#E5252A]/30 text-rose-200"
          : "bg-rose-50 border-rose-200 text-rose-700"
      }`}
    >
      <div className="flex items-center gap-2.5 text-sm">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon = Sparkles,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ElementType;
  action?: React.ReactNode;
}) {
  const { t } = useDashboardTheme();
  return (
    <div
      className={`rounded-2xl border border-dashed p-10 text-center flex flex-col items-center ${t.subCardBg}`}
    >
      <Icon className={`w-8 h-8 mb-3 ${t.subtleText}`} />
      <h4 className={`text-sm font-semibold ${t.heading}`}>{title}</h4>
      <p className={`mt-1 text-xs max-w-sm ${t.mutedText}`}>{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StudentDetailModal({
  student,
  onClose,
  onLogMentoring,
}: {
  student: ClassifiedStudent;
  onClose: () => void;
  onLogMentoring?: (studentId: string) => void;
}) {
  const { isDark, t } = useDashboardTheme();
  const StatusIcon =
    student.priority === "High"
      ? ShieldAlert
      : student.priority === "Moderate"
        ? AlertTriangle
        : CheckCircle2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl ${t.cardBg}`}
      >
        <div
          className={`sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b backdrop-blur-xl ${t.topbarBg}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E5252A]/15 text-[#ff6b5a] border border-[#E5252A]/30 flex items-center justify-center font-mono text-xs font-bold shrink-0">
              {student.id.replace("STU-", "")}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className={`text-base font-bold ${t.heading}`}>{student.id}</h2>
                <PriorityBadge priority={student.priority} full />
              </div>
              <p className={`text-xs ${t.mutedText}`}>
                Cohort {student.cohort} • Risk Index {student.riskScore}/100 (Decision Support Only)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-lg border cursor-pointer ${t.btnGhost}`}
            aria-label="Close student details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Core metrics */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Attendance", value: `${student.attendance}%`, num: student.attendance },
              { label: "Exam Marks", value: `${student.examMarks}%`, num: student.examMarks },
              {
                label: "Assignments",
                value: `${student.assignmentCompletion}%`,
                num: student.assignmentCompletion,
              },
            ].map((m) => (
              <div key={m.label} className={`rounded-xl border p-3.5 ${t.subCardBg}`}>
                <p className={`text-[11px] font-medium ${t.mutedText}`}>{m.label}</p>
                <p className={`mt-1 text-xl font-bold ${t.heading}`}>{m.value}</p>
                <div className="mt-2">
                  <ProgressBar value={m.num} height="h-1.5" />
                </div>
              </div>
            ))}
          </div>

          {/* Transparent Explanation */}
          <div
            className={`rounded-xl border p-4 ${
              student.priority === "High"
                ? isDark
                  ? "bg-[#E5252A]/10 border-[#E5252A]/30"
                  : "bg-rose-50 border-rose-200"
                : student.priority === "Moderate"
                  ? isDark
                    ? "bg-amber-500/10 border-amber-500/30"
                    : "bg-amber-50 border-amber-200"
                  : isDark
                    ? "bg-emerald-500/10 border-emerald-500/30"
                    : "bg-emerald-50 border-emerald-200"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <StatusIcon className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className={`text-xs font-semibold ${t.heading}`}>
                  Why This Student Received {student.priority} Support Priority
                </p>
                <p className={`mt-1 text-xs leading-relaxed ${t.bodyText}`}>
                  {student.summaryReason}
                </p>
                <ul className="mt-2 space-y-1">
                  {student.reasons.map((r) => (
                    <li key={r} className={`text-xs flex items-center gap-1.5 ${t.mutedText}`}>
                      <span className="w-1 h-1 rounded-full bg-current" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Recent 3-Assessment Trend */}
          <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
            <div className="flex items-center justify-between mb-3">
              <p className={`text-xs font-semibold ${t.heading}`}>
                Recent 3-Assessment Trend
              </p>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  student.trendDelta < 0 ? "text-[#ff6b5a]" : "text-emerald-400"
                }`}
              >
                {student.trendDelta < 0 ? (
                  <TrendingDown className="w-3.5 h-3.5" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5" />
                )}
                {student.trendDelta > 0 ? `+${student.trendDelta}` : student.trendDelta}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {student.recentTests.map((score, i) => (
                <div key={i} className={`rounded-lg border p-2.5 text-center ${t.cardBg}`}>
                  <p className={`text-[10px] ${t.mutedText}`}>Test {i + 1}</p>
                  <p className={`mt-0.5 text-sm font-bold ${t.heading}`}>{score}%</p>
                </div>
              ))}
            </div>
          </div>

          {/* Subject breakdown */}
          {student.subjects && student.subjects.length > 0 && (
            <div>
              <h4 className={`text-xs font-semibold mb-2.5 ${t.heading}`}>
                Subject-wise Breakdown
              </h4>
              <div className={`rounded-xl border overflow-hidden ${t.border}`}>
                <table className="w-full text-xs">
                  <thead className={`border-b ${t.tableHeader}`}>
                    <tr>
                      <th className="text-left px-3.5 py-2.5 font-medium">Subject</th>
                      <th className="text-right px-3.5 py-2.5 font-medium">Att.</th>
                      <th className="text-right px-3.5 py-2.5 font-medium">Marks</th>
                      <th className="text-right px-3.5 py-2.5 font-medium">Assign.</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${t.divider}`}>
                    {student.subjects.map((sub) => (
                      <tr key={sub.code}>
                        <td className="px-3.5 py-2.5">
                          <span className={`font-medium ${t.heading}`}>{sub.name}</span>
                          <span className={`ml-1.5 text-[10px] ${t.subtleText}`}>{sub.code}</span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">{sub.attendance}%</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold">{sub.marks}%</td>
                        <td className="px-3.5 py-2.5 text-right">{sub.assignments}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recommendation */}
          <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
            <p className={`text-xs font-semibold ${t.heading}`}>
              Recommended Faculty Support Action
            </p>
            <p className={`mt-1 text-xs leading-relaxed ${t.mutedText}`}>
              {student.suggestedAction}
            </p>
            <p className={`mt-2 text-[10px] italic ${t.subtleText}`}>
              Advisory recommendation only — academic decisions always remain with faculty.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            {onLogMentoring && (
              <button
                type="button"
                onClick={() => onLogMentoring(student.id)}
                className="px-4 py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition cursor-pointer"
              >
                Log Mentoring Session
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer ${t.btnGhost}`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
