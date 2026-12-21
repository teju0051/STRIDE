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
  AreaChart,
  Area,
  Legend,
} from "recharts";
import { useStudentData } from "../../components/student/useStudentData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  ProgressBar,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function StudentPerformancePage() {
  const { data, loading, error, reload } = useStudentData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading performance."} onRetry={reload} />;

  const { student } = data;
  const trendData = student.recentTests.map((score, idx) => ({
    test: `Assessment ${idx + 1}`,
    score,
    benchmark: data.rules.moderateMarksCutoff,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Academic Performance"
        description="Subject-wise marks, attendance, assignment completion, and overall performance trends."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <ChartCard
            title="Subject-wise Performance Comparison"
            subtitle="Exam marks, attendance, and assignment completion side by side"
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={student.subjects}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: t.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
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
                  <Bar dataKey="marks" name="Exam Marks %" fill="#E5252A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="attendance" name="Attendance %" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="assignments" name="Assignments %" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-5">
          <ChartCard
            title="Performance Trend vs Benchmark"
            subtitle={`Dashed line marks the ${data.rules.moderateMarksCutoff}% target threshold`}
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="stuPerfGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E5252A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#E5252A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                  <XAxis dataKey="test" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Area type="monotone" dataKey="score" name="Your Score %" stroke="#E5252A" fill="url(#stuPerfGrad)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="benchmark" name="Target %" stroke="#10B981" fill="none" strokeDasharray="5 5" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      <ChartCard
        title="Detailed Subject Breakdown"
        subtitle="Personal read-only academic record across all enrolled subjects"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Subject</th>
                <th className="text-left px-4 py-3 font-semibold">Attendance</th>
                <th className="text-left px-4 py-3 font-semibold">Exam Marks</th>
                <th className="text-left px-4 py-3 font-semibold">Assignments</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {student.subjects.map((sub) => {
                const status =
                  sub.marks >= 75 && sub.attendance >= 75
                    ? "On Track"
                    : sub.marks >= 55 && sub.attendance >= 65
                      ? "Watch"
                      : "Focus Needed";
                return (
                  <tr key={sub.code} className={t.tableHover}>
                    <td className="px-4 py-3.5">
                      <p className={`font-semibold ${t.heading}`}>{sub.name}</p>
                      <p className={`text-[10px] ${t.subtleText}`}>{sub.code}</p>
                    </td>
                    <td className="px-4 py-3.5 min-w-[140px]">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 font-medium">{sub.attendance}%</span>
                        <ProgressBar value={sub.attendance} height="h-1.5" />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 min-w-[140px]">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 font-semibold">{sub.marks}%</span>
                        <ProgressBar value={sub.marks} height="h-1.5" />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 min-w-[140px]">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 font-medium">{sub.assignments}%</span>
                        <ProgressBar value={sub.assignments} height="h-1.5" />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">{status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
