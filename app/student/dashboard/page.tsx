"use client";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarCheck,
  Award,
  ClipboardList,
  Activity,
  ShieldCheck,
  ArrowRight,
  Bell,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from "recharts";
import { useStudentData } from "../../components/student/useStudentData";
import {
  ChartCard,
  ErrorBanner,
  KpiCard,
  LoadingState,
  PageHeader,
  PriorityBadge,
  ProgressBar,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function StudentDashboardPage() {
  const { data, loading, error, reload } = useStudentData();
  const { isDark, t } = useDashboardTheme();

  if (loading) return <LoadingState label="Loading your personal academic overview..." />;
  if (error || !data) return <ErrorBanner message={error || "Unable to load data."} onRetry={reload} />;

  const { student, notifications, profile } = data;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const performanceStatus =
    student.examMarks >= 75
      ? "Strong Standing"
      : student.examMarks >= 60
        ? "Satisfactory"
        : "Needs Improvement";

  const trendData = student.recentTests.map((score, i) => ({
    name: `Test ${i + 1}`,
    score,
  }));

  const StatusIcon =
    student.priority === "High"
      ? ShieldAlert
      : student.priority === "Moderate"
        ? AlertTriangle
        : CheckCircle2;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${profile.name.split(" ")[0]}`}
        description={`Anonymized ID: ${student.id} • Cohort ${student.cohort} • Personal Read-Only View`}
        actions={
          <Link
            href="/student/support"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition"
          >
            View My Support Status
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* Support Priority Banner */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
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
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
            <StatusIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className={`text-sm font-bold ${t.heading}`}>
                Your Academic Support Status
              </h2>
              <PriorityBadge priority={student.priority} full />
            </div>
            <p className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${t.bodyText}`}>
              {student.summaryReason}
            </p>
          </div>
        </div>
        <Link
          href="/student/support"
          className={`px-4 py-2 rounded-xl border text-xs font-semibold shrink-0 text-center ${t.btnGhost}`}
        >
          See Why →
        </Link>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <KpiCard
          label="Total Subjects"
          value={student.subjects.length}
          sublabel="Enrolled this semester"
          icon={BookOpen}
          accent="indigo"
        />
        <KpiCard
          label="Overall Attendance"
          value={`${student.attendance}%`}
          sublabel={`Recommended target: ${data.rules.moderateAttendanceCutoff}%+`}
          icon={CalendarCheck}
          accent={
            student.attendance >= data.rules.moderateAttendanceCutoff
              ? "green"
              : student.attendance >= data.rules.highAttendanceCutoff
                ? "amber"
                : "red"
          }
        />
        <KpiCard
          label="Average Examination Marks"
          value={`${student.examMarks}%`}
          sublabel={`Target benchmark: ${data.rules.moderateMarksCutoff}%+`}
          icon={Award}
          accent={
            student.examMarks >= data.rules.moderateMarksCutoff
              ? "green"
              : student.examMarks >= data.rules.highMarksCutoff
                ? "amber"
                : "red"
          }
        />
        <KpiCard
          label="Assignment Completion"
          value={`${student.assignmentCompletion}%`}
          sublabel="Submitted across all subjects"
          icon={ClipboardList}
          accent={
            student.assignmentCompletion >= data.rules.moderateAssignmentCutoff
              ? "green"
              : student.assignmentCompletion >= data.rules.highAssignmentCutoff
                ? "amber"
                : "red"
          }
        />
        <KpiCard
          label="Academic Performance Status"
          value={performanceStatus}
          sublabel={`3-test trend: ${student.trendDelta > 0 ? "+" : ""}${student.trendDelta}%`}
          icon={Activity}
          accent="blue"
        />
        <KpiCard
          label="Support Priority Category"
          value={`${student.priority}`}
          sublabel="Explainable rule-based indicator"
          icon={ShieldCheck}
          accent={
            student.priority === "High"
              ? "red"
              : student.priority === "Moderate"
                ? "amber"
                : "green"
          }
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <ChartCard
            title="Subject-wise Examination Marks"
            subtitle="Compare your current score across each enrolled subject"
            action={
              <Link
                href="/student/performance"
                className="text-xs font-medium text-[#ff6b5a] hover:underline"
              >
                Full Analysis →
              </Link>
            }
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={student.subjects} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                  <XAxis
                    dataKey="code"
                    tick={{ fill: t.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: t.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.tooltipBg,
                      borderColor: t.tooltipBorder,
                      color: t.tooltipText,
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="marks" name="Exam Marks %" fill="#E5252A" radius={[8, 8, 0, 0]} />
                  <Bar
                    dataKey="attendance"
                    name="Attendance %"
                    fill="#3B82F6"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-5">
          <ChartCard
            title="Recent Assessment Trend"
            subtitle="Your score progression across the last 3 evaluations"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: t.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: t.chartAxis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: t.tooltipBg,
                      borderColor: t.tooltipBorder,
                      color: t.tooltipText,
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#FF7A59"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "#E5252A", strokeWidth: 2, stroke: "#fff" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Bottom Row: Attendance Progress + Recent Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <ChartCard
            title="Subject Attendance Progress"
            subtitle="Keep every subject above the recommended 75% mark"
          >
            <div className="space-y-4">
              {student.subjects.map((sub) => (
                <div key={sub.code}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className={`font-medium ${t.heading}`}>
                      {sub.name}{" "}
                      <span className={`font-normal ${t.subtleText}`}>({sub.code})</span>
                    </span>
                    <span className={`font-semibold ${t.bodyText}`}>{sub.attendance}%</span>
                  </div>
                  <ProgressBar value={sub.attendance} />
                </div>
              ))}
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-6">
          <ChartCard
            title="Recent Notifications"
            subtitle={`${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}`}
            action={
              <Link
                href="/student/notifications"
                className="text-xs font-medium text-[#ff6b5a] hover:underline"
              >
                View All →
              </Link>
            }
          >
            <div className="space-y-3">
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3.5 flex items-start gap-3 ${t.subCardBg}`}
                >
                  <div className="w-8 h-8 rounded-lg bg-[#E5252A]/15 text-[#ff6b5a] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs font-semibold truncate ${t.heading}`}>
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[#E5252A] shrink-0" />
                      )}
                    </div>
                    <p className={`mt-1 text-xs leading-relaxed ${t.mutedText}`}>
                      {n.message}
                    </p>
                  </div>
                </div>
              ))}
              {notifications.length === 0 && (
                <p className={`text-xs py-6 text-center ${t.mutedText}`}>
                  No notifications yet.
                </p>
              )}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
