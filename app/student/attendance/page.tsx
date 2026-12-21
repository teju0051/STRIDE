"use client";

import React from "react";
import { CalendarCheck, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useStudentData } from "../../components/student/useStudentData";
import {
  ChartCard,
  ErrorBanner,
  KpiCard,
  LoadingState,
  PageHeader,
  ProgressBar,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function StudentAttendancePage() {
  const { data, loading, error, reload } = useStudentData();
  const { isDark, t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading attendance."} onRetry={reload} />;

  const { student, rules } = data;
  const target = rules.moderateAttendanceCutoff;
  const gap = target - student.attendance;
  const belowCount = student.subjects.filter((s) => s.attendance < target).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Track your overall and subject-wise attendance against institutional benchmarks."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Overall Attendance"
          value={`${student.attendance}%`}
          sublabel={gap > 0 ? `${gap}% below recommended target` : "Above recommended target"}
          icon={CalendarCheck}
          accent={student.attendance >= target ? "green" : student.attendance >= rules.highAttendanceCutoff ? "amber" : "red"}
        />
        <KpiCard
          label="Target Threshold"
          value={`${target}%`}
          sublabel={`High-priority alert below ${rules.highAttendanceCutoff}%`}
          icon={CheckCircle2}
          accent="blue"
        />
        <KpiCard
          label="Subjects Below Target"
          value={belowCount}
          sublabel={`Out of ${student.subjects.length} enrolled subjects`}
          icon={AlertTriangle}
          accent={belowCount > 0 ? "amber" : "green"}
        />
      </div>

      {gap > 0 && (
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            isDark
              ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm leading-relaxed">
            Your overall attendance is <strong>{student.attendance}%</strong>, which is{" "}
            <strong>{gap}% below</strong> the recommended <strong>{target}%</strong> level.
            Attending upcoming lectures consistently will help move your support priority back to Low.
          </p>
        </div>
      )}

      <ChartCard
        title="Subject-wise Attendance Indicators"
        subtitle="Attendance records are read-only and maintained by faculty"
      >
        <div className="space-y-5">
          {student.subjects.map((sub) => {
            const ok = sub.attendance >= target;
            return (
              <div key={sub.code} className={`rounded-xl border p-4 ${t.subCardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div>
                    <p className={`text-sm font-semibold ${t.heading}`}>{sub.name}</p>
                    <p className={`text-[11px] ${t.subtleText}`}>{sub.code}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${t.heading}`}>{sub.attendance}%</p>
                    <p
                      className={`text-[11px] font-medium ${
                        ok ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      {ok ? "Meeting Benchmark" : `${target - sub.attendance}% below ${target}%`}
                    </p>
                  </div>
                </div>
                <ProgressBar value={sub.attendance} height="h-2.5" />
              </div>
            );
          })}
        </div>
      </ChartCard>
    </div>
  );
}
