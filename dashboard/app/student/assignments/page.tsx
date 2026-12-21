"use client";

import React from "react";
import { ClipboardList, CheckCircle2, Clock } from "lucide-react";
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

export default function StudentAssignmentsPage() {
  const { data, loading, error, reload } = useStudentData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading assignments."} onRetry={reload} />;

  const { student, rules } = data;
  const onTrackCount = student.subjects.filter(
    (s) => s.assignments >= rules.moderateAssignmentCutoff,
  ).length;
  const needsCatchup = student.subjects.length - onTrackCount;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Monitor assignment completion across each subject to stay ahead of deadlines."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Overall Completion"
          value={`${student.assignmentCompletion}%`}
          sublabel={`Goal: ${rules.moderateAssignmentCutoff}%+`}
          icon={ClipboardList}
          accent={student.assignmentCompletion >= rules.moderateAssignmentCutoff ? "green" : student.assignmentCompletion >= rules.highAssignmentCutoff ? "amber" : "red"}
        />
        <KpiCard
          label="Subjects On Track"
          value={onTrackCount}
          sublabel="Meeting submission goal"
          icon={CheckCircle2}
          accent="green"
        />
        <KpiCard
          label="Subjects Needing Catch-up"
          value={needsCatchup}
          sublabel="Pending practice work"
          icon={Clock}
          accent={needsCatchup > 0 ? "amber" : "green"}
        />
      </div>

      <ChartCard
        title="Subject-wise Assignment Progress"
        subtitle="Estimated from verified faculty submissions"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {student.subjects.map((sub) => {
            const done = Math.round((sub.assignments / 100) * 10);
            const pending = Math.max(0, 10 - done);
            return (
              <div key={sub.code} className={`rounded-xl border p-5 space-y-3 ${t.subCardBg}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className={`text-sm font-semibold ${t.heading}`}>{sub.name}</h4>
                    <p className={`text-[11px] ${t.subtleText}`}>{sub.code}</p>
                  </div>
                  <span className={`text-lg font-bold ${t.heading}`}>{sub.assignments}%</span>
                </div>
                <ProgressBar value={sub.assignments} height="h-2.5" />
                <div className={`flex items-center justify-between text-[11px] ${t.mutedText}`}>
                  <span>{done} submitted</span>
                  <span>{pending} remaining</span>
                </div>
              </div>
            );
          })}
        </div>
      </ChartCard>
    </div>
  );
}
