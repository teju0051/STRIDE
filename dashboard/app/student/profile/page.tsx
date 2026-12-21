"use client";

import React from "react";
import { UserCircle, ShieldCheck, Lock, Mail, BookOpen } from "lucide-react";
import { useStudentData } from "../../components/student/useStudentData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  PriorityBadge,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function StudentProfilePage() {
  const { data, loading, error, reload } = useStudentData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading profile."} onRetry={reload} />;

  const { profile, student } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Your student account details and role-based privacy protections."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <ChartCard title="Student Identity">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-xl font-bold shrink-0">
                {profile.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className={`text-lg font-bold truncate ${t.heading}`}>
                  {profile.name}
                </h2>
                <p className={`text-xs truncate ${t.mutedText}`}>{profile.email}</p>
                <div className="mt-2">
                  <PriorityBadge priority={student.priority} full />
                </div>
              </div>
            </div>

            <div className={`mt-6 space-y-3 pt-5 border-t ${t.border} text-xs`}>
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-2 ${t.mutedText}`}>
                  <UserCircle className="w-4 h-4" />
                  Anonymized ID
                </span>
                <span className={`font-mono font-semibold ${t.heading}`}>{profile.studentId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-2 ${t.mutedText}`}>
                  <BookOpen className="w-4 h-4" />
                  Cohort / Group
                </span>
                <span className={`font-semibold ${t.heading}`}>{profile.cohort}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-2 ${t.mutedText}`}>
                  <Mail className="w-4 h-4" />
                  Department
                </span>
                <span className={`font-semibold ${t.heading}`}>{profile.department}</span>
              </div>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-7">
          <ChartCard
            title="Access & Privacy Permissions"
            subtitle="Server-enforced Role-Based Access Control (RBAC)"
          >
            <div className="space-y-3">
              {[
                {
                  icon: ShieldCheck,
                  title: "Strict Personal Data Scope",
                  desc: "You can only view your own attendance, examination marks, assignment progress, and mentoring updates.",
                },
                {
                  icon: Lock,
                  title: "Read-Only Academic Records",
                  desc: "Students cannot upload CSV files, modify examination marks, alter attendance percentages, or access Faculty/Admin portals.",
                },
              ].map((item) => (
                <div key={item.title} className={`rounded-xl border p-4 flex items-start gap-3 ${t.subCardBg}`}>
                  <item.icon className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className={`text-xs font-semibold ${t.heading}`}>{item.title}</p>
                    <p className={`mt-1 text-xs leading-relaxed ${t.mutedText}`}>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
