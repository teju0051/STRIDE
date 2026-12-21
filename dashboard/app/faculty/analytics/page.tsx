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
  ScatterChart,
  Scatter,
  ZAxis,
  Legend,
} from "recharts";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function FacultyAnalyticsPage() {
  const { data, loading, error, reload } = useFacultyData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState label="Computing academic analytics..." />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load analytics."} onRetry={reload} />;

  const { analytics } = data;
  const highScatter = analytics.scatterData.filter((d) => d.priority === "High");
  const modScatter = analytics.scatterData.filter((d) => d.priority === "Moderate");
  const lowScatter = analytics.scatterData.filter((d) => d.priority === "Low");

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
        title="Academic Analysis"
        description={`Six dynamic visualizations computed live from ${analytics.total} student records. Uploading new CSV data updates every chart immediately.`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Support Priority Donut */}
        <ChartCard
          title="1. Support Category Distribution"
          subtitle="Proportion of students across High, Moderate, and Low tiers"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.priorityDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={95}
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

        {/* 2. Attendance Distribution */}
        <ChartCard
          title="2. Attendance Distribution"
          subtitle="Student count grouped by attendance percentage band"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.attendanceBuckets} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                <XAxis dataKey="range" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Students" fill="#3B82F6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 3. Exam Performance Distribution */}
        <ChartCard
          title="3. Examination Performance Distribution"
          subtitle="Student count grouped by examination marks band"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.marksBuckets} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                <XAxis dataKey="range" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Students" fill="#E5252A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 4. Assignment Completion Analysis */}
        <ChartCard
          title="4. Assignment Completion Analysis"
          subtitle="Submission completeness across the cohort"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.assignmentBuckets} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                <XAxis dataKey="range" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Students" fill="#10B981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 5. Attendance vs Exam Marks Scatter */}
        <ChartCard
          title="5. Attendance vs Examination Marks"
          subtitle="Correlation colored by assigned support priority tier"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} />
                <XAxis
                  type="number"
                  dataKey="attendance"
                  name="Attendance"
                  unit="%"
                  domain={[30, 100]}
                  tick={{ fill: t.chartAxis, fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="examMarks"
                  name="Exam Marks"
                  unit="%"
                  domain={[25, 100]}
                  tick={{ fill: t.chartAxis, fontSize: 11 }}
                />
                <ZAxis range={[60, 140]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Scatter name="High Priority" data={highScatter} fill="#E5252A" />
                <Scatter name="Moderate Priority" data={modScatter} fill="#F59E0B" />
                <Scatter name="Low Priority" data={lowScatter} fill="#10B981" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 6. Subject-wise Comparison */}
        <ChartCard
          title="6. Subject-wise Comparison"
          subtitle="Average marks, attendance, and assignment completion per subject"
        >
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
                <Bar dataKey="avgAssignments" name="Avg Assign. %" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
