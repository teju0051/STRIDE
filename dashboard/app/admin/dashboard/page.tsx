"use client";

import React from "react";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  Database,
  AlertCircle,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Settings,
  Activity,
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
  Legend,
} from "recharts";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ChartCard,
  ErrorBanner,
  KpiCard,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function AdminDashboardPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState label="Loading institutional command center..." />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load admin overview."} onRetry={reload} />;

  const { summary, analytics, activityLogs, rules } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Overview"
        description={`Institution-wide academic oversight, user governance, and Rule Engine ${rules.version} controls.`}
        actions={
          <>
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition"
            >
              <Settings className="w-3.5 h-3.5" />
              Configure Rules
            </Link>
            <Link
              href="/admin/users"
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition ${t.btnGhost}`}
            >
              <Users className="w-3.5 h-3.5" />
              Manage Users
            </Link>
          </>
        }
      />

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Registered Students"
          value={summary.totalRegisteredStudents}
          sublabel="Portal accounts"
          icon={GraduationCap}
          accent="indigo"
        />
        <KpiCard
          label="Total Faculty Members"
          value={summary.totalFaculty}
          sublabel="Active educators"
          icon={Users}
          accent="blue"
        />
        <KpiCard
          label="Total Academic Records"
          value={summary.totalAcademicRecords}
          sublabel={`${analytics.avgAttendance}% avg att. • ${analytics.avgMarks}% avg marks`}
          icon={Database}
          accent="default"
        />
        <KpiCard
          label="Requiring Support"
          value={summary.totalRequiringSupport}
          sublabel="High + Moderate combined"
          icon={AlertCircle}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          label="Total High Support Priority"
          value={summary.highSupport}
          sublabel="Immediate mentoring attention"
          icon={ShieldAlert}
          accent="red"
        />
        <KpiCard
          label="Total Moderate Support Priority"
          value={summary.moderateSupport}
          sublabel="Supportive check-in advised"
          icon={AlertTriangle}
          accent="amber"
        />
        <KpiCard
          label="Total Low Support Priority"
          value={summary.lowSupport}
          sublabel="Meeting all benchmarks"
          icon={CheckCircle2}
          accent="green"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <ChartCard
            title="Institution Support Distribution"
            subtitle="Live counts across all academic records"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.priorityDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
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
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-7">
          <ChartCard
            title="Cohort Performance Comparison"
            subtitle="Average marks & attendance by academic cohort"
            action={
              <Link
                href="/admin/analytics"
                className="text-xs font-medium text-[#ff6b5a] hover:underline"
              >
                Full Analytics →
              </Link>
            }
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.cohorts}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.chartGrid} vertical={false} />
                  <XAxis dataKey="cohort" tick={{ fill: t.chartAxis, fontSize: 11 }} axisLine={false} tickLine={false} />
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
                  <Bar dataKey="avgAttendance" name="Avg Att. %" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avgMarks" name="Avg Marks %" fill="#E5252A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Recent Activity */}
      <ChartCard
        title="Recent System Activity"
        subtitle="Audit trail of logins, dataset uploads, rule updates, and account changes"
        action={
          <Link
            href="/admin/activity"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#ff6b5a] hover:underline"
          >
            View All Logs
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      >
        <div className="space-y-2.5">
          {activityLogs.slice(0, 6).map((log) => (
            <div
              key={log.id}
              className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs ${t.subCardBg}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className={`font-semibold truncate ${t.heading}`}>
                    {log.action.replace(/_/g, " ")} —{" "}
                    <span className="font-normal">{log.actorName}</span>
                  </p>
                  <p className={`text-[11px] truncate ${t.mutedText}`}>{log.details}</p>
                </div>
              </div>
              <span className={`text-[10px] shrink-0 ${t.subtleText}`}>
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
