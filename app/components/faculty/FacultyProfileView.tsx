"use client";

import React from "react";
import { ShieldCheck, BookOpen, Mail, Building2 } from "lucide-react";
import { SessionUser } from "@/types";
import { ChartCard, PageHeader } from "../dashboard/UiPrimitives";
import { useDashboardTheme } from "../dashboard/ThemeContext";

export default function FacultyProfileView({ user }: { user: SessionUser }) {
  const { isDark, t } = useDashboardTheme();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Profile"
        description="Your assigned department, courses, and server-enforced faculty permissions."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <ChartCard title="Faculty Identity">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E5252A] to-[#FF7A59] text-white flex items-center justify-center text-xl font-bold shrink-0">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className={`text-lg font-bold truncate ${t.heading}`}>
                  {user.name}
                </h2>
                <p className={`text-xs truncate ${t.mutedText}`}>{user.email}</p>
                <span
                  className={`inline-block mt-2 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                    isDark
                      ? "bg-[#E5252A]/15 text-[#ff7066] border-[#E5252A]/35"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  Faculty Role • {user.facultyId || "FAC-101"}
                </span>
              </div>
            </div>

            <div className={`mt-6 space-y-3 pt-4 border-t text-xs ${t.border}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-2 ${t.mutedText}`}>
                  <Building2 className="w-4 h-4" />
                  Department
                </span>
                <span className={`font-semibold ${t.heading}`}>
                  {user.department || "Computer Science"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-2 ${t.mutedText}`}>
                  <Mail className="w-4 h-4" />
                  Email
                </span>
                <span className={`font-semibold truncate ${t.heading}`}>
                  {user.email}
                </span>
              </div>
              <div>
                <span className={`inline-flex items-center gap-2 mb-2 ${t.mutedText}`}>
                  <BookOpen className="w-4 h-4" />
                  Assigned Subjects
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    user.assignedSubjects || [
                      "Data Structures",
                      "Math & Algorithms",
                    ]
                  ).map((sub) => (
                    <span
                      key={sub}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] ${t.subCardBg} ${t.bodyText}`}
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-7">
          <ChartCard
            title="Role-Based Access Permissions"
            subtitle="Enforced server-side on every route and API endpoint"
          >
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-4 flex items-center gap-2.5 text-xs font-semibold ${t.subCardBg} ${t.heading}`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                Active Faculty Policy
              </div>
              <ul className={`space-y-2.5 text-xs ${t.bodyText}`}>
                <li>✅ View, search, filter, and inspect anonymized student academic records</li>
                <li>✅ Upload validated CSV datasets and add individual student records</li>
                <li>✅ View dynamic academic analytics, subject comparisons, and declining trends</li>
                <li>✅ Log mentoring sessions and export analysed CSV reports</li>
                <li className={t.subtleText}>
                  🔒 Cannot access Admin portal, manage system users, or edit global RBAC rules
                </li>
              </ul>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
