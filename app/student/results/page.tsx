"use client";

import React from "react";
import { Award, TrendingDown, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { useStudentData } from "../../components/student/useStudentData";
import {
  ChartCard,
  ErrorBanner,
  KpiCard,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function StudentResultsPage() {
  const { data, loading, error, reload } = useStudentData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading exam results."} onRetry={reload} />;

  const { student, rules } = data;
  const highest = Math.max(...student.subjects.map((s) => s.marks), 0);
  const lowest = Math.min(...student.subjects.map((s) => s.marks), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination Results"
        description="Your verified subject-wise examination marks and recent assessment progression."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Average Exam Marks"
          value={`${student.examMarks}%`}
          sublabel={`Target benchmark: ${rules.moderateMarksCutoff}%`}
          icon={Award}
          accent={student.examMarks >= rules.moderateMarksCutoff ? "green" : student.examMarks >= rules.highMarksCutoff ? "amber" : "red"}
        />
        <KpiCard
          label="Highest Subject Score"
          value={`${highest}%`}
          sublabel="Best current subject"
          icon={TrendingUp}
          accent="green"
        />
        <KpiCard
          label="Lowest Subject Score"
          value={`${lowest}%`}
          sublabel="Recommended focus area"
          icon={TrendingDown}
          accent={lowest < rules.highMarksCutoff ? "red" : "amber"}
        />
      </div>

      <ChartCard
        title="Marks Distribution by Subject"
        subtitle={`Reference line indicates ${rules.moderateMarksCutoff}% target score`}
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={student.subjects} barSize={40}>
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
              <ReferenceLine y={rules.moderateMarksCutoff} stroke="#10B981" strokeDasharray="4 4" />
              <Bar dataKey="marks" name="Exam Marks %" fill="#E5252A" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Recent 3 Assessments" subtitle="Scores recorded in chronological order">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {student.recentTests.map((score, i) => (
            <div key={i} className={`rounded-xl border p-5 text-center ${t.subCardBg}`}>
              <p className={`text-xs font-medium ${t.mutedText}`}>Assessment {i + 1}</p>
              <p className={`mt-2 text-3xl font-bold ${t.heading}`}>{score}%</p>
              <p className={`mt-1 text-[11px] ${score >= rules.moderateMarksCutoff ? "text-emerald-400" : "text-amber-400"}`}>
                {score >= rules.moderateMarksCutoff ? "Above Benchmark" : "Below Benchmark"}
              </p>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
