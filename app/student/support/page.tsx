"use client";

import React from "react";
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  Info,
} from "lucide-react";
import { useStudentData } from "../../components/student/useStudentData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  PriorityBadge,
  ProgressBar,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function StudentSupportPage() {
  const { data, loading, error, reload } = useStudentData();
  const { isDark, t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading support status."} onRetry={reload} />;

  const { student, rules, mentoringRecords } = data;
  const Icon =
    student.priority === "High"
      ? ShieldAlert
      : student.priority === "Moderate"
        ? AlertTriangle
        : CheckCircle2;

  const checks = [
    {
      label: "Attendance Percentage",
      current: student.attendance,
      modCutoff: rules.moderateAttendanceCutoff,
      highCutoff: rules.highAttendanceCutoff,
    },
    {
      label: "Examination Marks",
      current: student.examMarks,
      modCutoff: rules.moderateMarksCutoff,
      highCutoff: rules.highMarksCutoff,
    },
    {
      label: "Assignment Completion",
      current: student.assignmentCompletion,
      modCutoff: rules.moderateAssignmentCutoff,
      highCutoff: rules.highAssignmentCutoff,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Support Status"
        description="Transparent, explainable breakdown of your current academic support priority."
      />

      <div
        className={`rounded-2xl border p-6 sm:p-8 ${
          student.priority === "High"
            ? isDark
              ? "bg-[#E5252A]/10 border-[#E5252A]/35"
              : "bg-rose-50 border-rose-200"
            : student.priority === "Moderate"
              ? isDark
                ? "bg-amber-500/10 border-amber-500/35"
                : "bg-amber-50 border-amber-200"
              : isDark
                ? "bg-emerald-500/10 border-emerald-500/35"
                : "bg-emerald-50 border-emerald-200"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-black/15 flex items-center justify-center shrink-0">
            <Icon className="w-7 h-7" />
          </div>
          <div className="flex-1">
            <PriorityBadge priority={student.priority} full />
            <h2 className={`mt-2.5 text-lg sm:text-xl font-bold ${t.heading}`}>
              {student.priority} Support Priority
            </h2>
            <p className={`mt-1.5 text-sm leading-relaxed ${t.bodyText}`}>
              {student.summaryReason}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-current/15">
          <p className={`text-xs font-semibold mb-2 ${t.heading}`}>
            Triggered Rule Indicators:
          </p>
          <ul className="space-y-1.5">
            {student.reasons.map((r) => (
              <li key={r} className={`text-xs flex items-center gap-2 ${t.bodyText}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {r}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ChartCard
        title={`Rule Engine Transparency (${rules.version})`}
        subtitle="Exact thresholds used to determine support priority — no black-box scoring"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {checks.map((c) => {
            const state =
              c.current < c.highCutoff
                ? "Below High Cutoff"
                : c.current < c.modCutoff
                  ? "Below Moderate Target"
                  : "Meeting Benchmark";
            return (
              <div key={c.label} className={`rounded-xl border p-4 space-y-2.5 ${t.subCardBg}`}>
                <p className={`text-xs font-medium ${t.mutedText}`}>{c.label}</p>
                <p className={`text-2xl font-bold ${t.heading}`}>{c.current}%</p>
                <ProgressBar value={c.current} height="h-2" />
                <div className={`text-[11px] space-y-0.5 ${t.mutedText}`}>
                  <p>High priority if &lt; {c.highCutoff}%</p>
                  <p>Moderate priority if &lt; {c.modCutoff}%</p>
                </div>
                <p className={`text-xs font-semibold ${t.heading}`}>{state}</p>
              </div>
            );
          })}
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <ChartCard
            title="Suggested Next Steps"
            subtitle="Supportive guidance prepared for your academic growth"
          >
            <div className={`rounded-xl border p-4 space-y-2 ${t.subCardBg}`}>
              <p className={`text-xs leading-relaxed ${t.bodyText}`}>
                {student.suggestedAction}
              </p>
              <div className={`flex items-start gap-2 pt-2 text-[11px] ${t.subtleText}`}>
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <p>
                  This classification is strictly a decision-support indicator to help faculty offer timely mentoring. It does not affect grading or impose any automated penalty.
                </p>
              </div>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-6">
          <ChartCard
            title="Faculty Mentoring Updates"
            subtitle="Recent supportive notes shared by your instructors"
          >
            <div className="space-y-3">
              {mentoringRecords.map((rec) => (
                <div key={rec.id} className={`rounded-xl border p-4 space-y-1.5 ${t.subCardBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${t.heading}`}>
                      <HeartHandshake className="w-3.5 h-3.5 text-[#ff6b5a]" />
                      {rec.facultyName}
                    </span>
                    <span className={`text-[10px] ${t.subtleText}`}>{rec.date}</span>
                  </div>
                  <p className={`text-xs ${t.bodyText}`}>{rec.concern}</p>
                  <p className={`text-xs ${t.mutedText}`}>
                    <strong>Next Step:</strong> {rec.suggestedAction}
                  </p>
                </div>
              ))}
              {mentoringRecords.length === 0 && (
                <p className={`text-xs py-6 text-center ${t.mutedText}`}>
                  No mentoring updates logged yet.
                </p>
              )}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
