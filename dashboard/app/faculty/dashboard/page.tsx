"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  CalendarCheck,
  Award,
  UploadCloud,
  UserPlus,
  TrendingDown,
  ArrowRight,
} from "lucide-react";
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
} from "recharts";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import {
  ChartCard,
  ErrorBanner,
  KpiCard,
  LoadingState,
  PageHeader,
  PriorityBadge,
  StudentDetailModal,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { ClassifiedStudent } from "@/types";

export default function FacultyDashboardPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useFacultyData();
  const { t } = useDashboardTheme();
  const [selected, setSelected] = useState<ClassifiedStudent | null>(null);

  if (loading) return <LoadingState label="Analyzing student cohort records..." />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load data."} onRetry={reload} />;

  const { analytics, students, rules } = data;
  const decliningStudents = students.filter((s) => s.decliningTrend).slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Overview"
        description={`Rule Engine ${rules.version} • Live dynamic classification across ${analytics.total} anonymized student records`}
        actions={
          <>
            <Link
              href="/faculty/upload"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Upload CSV
            </Link>
            <Link
              href="/faculty/add"
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition ${t.btnGhost}`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Student
            </Link>
          </>
        }
      />

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard
          label="Total Students"
          value={analytics.total}
          sublabel={`Across ${analytics.cohorts.length} cohorts`}
          icon={Users}
          accent="indigo"
        />
        <KpiCard
          label="Low Support Priority"
          value={analytics.low}
          sublabel={`${analytics.total ? Math.round((analytics.low / analytics.total) * 100) : 0}% on track`}
          icon={CheckCircle2}
          accent="green"
        />
        <KpiCard
          label="Moderate Support Priority"
          value={analytics.moderate}
          sublabel="Recommended check-in"
          icon={AlertTriangle}
          accent="amber"
        />
        <KpiCard
          label="High Support Priority"
          value={analytics.high}
          sublabel="Urgent mentoring review"
          icon={ShieldAlert}
          accent="red"
        />
        <KpiCard
          label="Average Attendance"
          value={`${analytics.avgAttendance}%`}
          sublabel={`Target benchmark: ${rules.moderateAttendanceCutoff}%+`}
          icon={CalendarCheck}
          accent="blue"
        />
        <KpiCard
          label="Average Examination Marks"
          value={`${analytics.avgMarks}%`}
          sublabel={`Target benchmark: ${rules.moderateMarksCutoff}%+`}
          icon={Award}
          accent={analytics.avgMarks >= rules.moderateMarksCutoff ? "green" : "amber"}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <ChartCard
            title="Support Priority Distribution"
            subtitle="Live breakdown by transparent IF-THEN rules"
            action={
              <Link
                href="/faculty/priority"
                className="text-xs font-medium text-[#ff6b5a] hover:underline"
              >
                Inspect Rules →
              </Link>
            }
          >
            <div className="h-64 w-full flex flex-col items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.priorityDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {analytics.priorityDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.tooltipBg,
                      borderColor: t.tooltipBorder,
                      color: t.tooltipText,
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
              {analytics.priorityDistribution.map((entry) => (
                <div key={entry.name} className={`rounded-xl border p-2.5 ${t.subCardBg}`}>
                  <div className="flex items-center justify-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className={`font-semibold ${t.heading}`}>{entry.value}</span>
                  </div>
                  <p className={`text-[10px] mt-0.5 truncate ${t.mutedText}`}>
                    {entry.priority}
                  </p>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-7">
          <ChartCard
            title="Attendance Distribution"
            subtitle="Number of students across attendance bands"
            action={
              <Link
                href="/faculty/analytics"
                className="text-xs font-medium text-[#ff6b5a] hover:underline"
              >
                All 6 Charts →
              </Link>
            }
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.attendanceBuckets} barSize={38}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                  <XAxis dataKey="range" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.tooltipBg,
                      borderColor: t.tooltipBorder,
                      color: t.tooltipText,
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" name="Students" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Declining Trend Early-Warning Table */}
      <ChartCard
        title="Early Warning: Declining 3-Test Trends"
        subtitle={`${analytics.declining} student${analytics.declining === 1 ? "" : "s"} flagged for consecutive score drops — advisory review only`}
        action={
          <Link
            href="/faculty/students"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#ff6b5a] hover:underline"
          >
            All Student Records
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Student ID</th>
                <th className="text-left px-4 py-3 font-semibold">Cohort</th>
                <th className="text-left px-4 py-3 font-semibold">Trend (T1→T3)</th>
                <th className="text-left px-4 py-3 font-semibold">Priority</th>
                <th className="text-left px-4 py-3 font-semibold">Reason</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {decliningStudents.map((s) => (
                <tr key={s.id} className={t.tableHover}>
                  <td className={`px-4 py-3 font-mono font-semibold ${t.heading}`}>{s.id}</td>
                  <td className={`px-4 py-3 ${t.mutedText}`}>{s.cohort}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#ff6b5a]">
                      <TrendingDown className="w-3.5 h-3.5" />
                      {s.recentTests.join(" → ")}% ({s.trendDelta}%)
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={s.priority} />
                  </td>
                  <td className={`px-4 py-3 max-w-xs truncate ${t.mutedText}`}>
                    {s.reasons[0]}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(s)}
                      className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${t.btnGhost}`}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {decliningStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className={`px-4 py-8 text-center ${t.mutedText}`}>
                    No declining 3-test trends detected right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {selected && (
        <StudentDetailModal
          student={selected}
          onClose={() => setSelected(null)}
          onLogMentoring={(id) => router.push(`/faculty/mentoring?studentId=${encodeURIComponent(id)}`)}
        />
      )}
    </div>
  );
}
