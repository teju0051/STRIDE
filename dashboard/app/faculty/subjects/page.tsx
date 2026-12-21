"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  ProgressBar,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function FacultySubjectsPage() {
  const { data, loading, error, reload } = useFacultyData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load subjects."} onRetry={reload} />;

  const { analytics } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subject-wise Performance"
        description="Identify courses where students need extra revision clinics or peer tutoring."
      />

      <ChartCard
        title="Average Scores Across All Subjects"
        subtitle="Marks, attendance, and assignment averages aggregated from student records"
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.subjects}>
              <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: t.tooltipBg,
                  borderColor: t.tooltipBorder,
                  color: t.tooltipText,
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="avgMarks" name="Avg Marks %" fill="#E5252A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avgAttendance" name="Avg Attendance %" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avgAssignments" name="Avg Assignments %" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {analytics.subjects.map((sub) => (
          <div key={sub.name} className={`rounded-2xl border p-5 space-y-4 ${t.cardBg}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className={`text-sm font-bold ${t.heading}`}>{sub.name}</h3>
                <p className={`text-[11px] ${t.subtleText}`}>
                  {sub.code} • {sub.studentCount} students tracked
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#E5252A]/15 text-[#ff7066] text-[10px] font-semibold">
                {sub.highCount} High Risk
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className={t.mutedText}>Average Marks</span>
                  <span className={`font-semibold ${t.heading}`}>{sub.avgMarks}%</span>
                </div>
                <ProgressBar value={sub.avgMarks} height="h-1.5" />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className={t.mutedText}>Average Attendance</span>
                  <span className={`font-semibold ${t.heading}`}>{sub.avgAttendance}%</span>
                </div>
                <ProgressBar value={sub.avgAttendance} height="h-1.5" />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className={t.mutedText}>Average Assignments</span>
                  <span className={`font-semibold ${t.heading}`}>{sub.avgAssignments}%</span>
                </div>
                <ProgressBar value={sub.avgAssignments} height="h-1.5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
