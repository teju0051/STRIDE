"use client";

import React from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function AdminAnalyticsPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load analytics."} onRetry={reload} />;

  const { analytics } = data;
  const tooltipStyle = {
    backgroundColor: t.tooltipBg,
    borderColor: t.tooltipBorder,
    color: t.tooltipText,
    borderRadius: 12,
    fontSize: 12,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institution-Wide Academic Analytics"
        description={`Cross-cohort insights aggregated from ${analytics.total} student records and ${analytics.subjects.length} subjects.`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Students by Support Category" subtitle="High, Moderate, and Low distribution">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.priorityDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={92}
                  paddingAngle={4}
                  label
                >
                  {analytics.priorityDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Examination Performance Trends" subtitle="Overall vs High-Priority vs Low-Priority cohorts across 3 tests">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.testTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                <XAxis dataKey="assessment" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="lowGroupAvg" name="Low Priority Avg %" stroke="#10B981" strokeWidth={2.5} />
                <Line type="monotone" dataKey="avgScore" name="Institution Avg %" stroke="#3B82F6" strokeWidth={2.5} />
                <Line type="monotone" dataKey="highGroupAvg" name="High Priority Avg %" stroke="#E5252A" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Attendance Trends by Cohort" subtitle="Average attendance and assignments per cohort">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.cohorts}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                <XAxis dataKey="cohort" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="avgAttendance" name="Attendance %" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgAssignments" name="Assignments %" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Subject-wise Academic Comparison" subtitle="Average marks, attendance, and assignments">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.subjects}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="avgMarks" name="Avg Marks %" fill="#E5252A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgAttendance" name="Avg Att. %" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
