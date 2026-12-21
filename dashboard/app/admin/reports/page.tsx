"use client";

import React from "react";
import { FileDown, FileSpreadsheet, Printer } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import { downloadCsvFile } from "@/lib/csvUtils";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function AdminReportsPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load reports."} onRetry={reload} />;

  const exportInstitutionAnalytics = () => {
    downloadCsvFile(
      "stride-institution-analytics.csv",
      ["Student_ID", "Cohort", "Attendance_%", "Exam_Marks_%", "Assignments_%", "Priority", "Risk_Index", "Reasons"],
      data.students.map((s) => [
        s.id,
        s.cohort,
        s.attendance,
        s.examMarks,
        s.assignmentCompletion,
        `${s.priority} Support Priority`,
        s.riskScore,
        s.reasons.join("; "),
      ]),
    );
  };

  const exportUsersDirectory = () => {
    downloadCsvFile(
      "stride-users-directory.csv",
      ["UID", "Name", "Email", "Role", "Status", "Department", "Student_or_Faculty_ID"],
      data.users.map((u) => [
        u.uid,
        u.name,
        u.email,
        u.role,
        u.status,
        u.department || "",
        u.studentId || u.facultyId || "",
      ]),
    );
  };

  const exportAuditLogs = () => {
    downloadCsvFile(
      "stride-audit-activity-logs.csv",
      ["ID", "Action", "Actor", "Role", "Target", "Details", "Timestamp"],
      data.activityLogs.map((l) => [
        l.id,
        l.action,
        l.actorName,
        l.actorRole,
        l.target || "",
        l.details,
        l.createdAt,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institutional Reports"
        description="Export institution-wide academic analytics, user directories, and compliance audit logs."
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "Full Academic Analytics CSV",
            desc: `All ${data.students.length} anonymized student records with computed priority classifications.`,
            action: exportInstitutionAnalytics,
          },
          {
            title: "User & Role Directory CSV",
            desc: `All ${data.users.length} registered Student, Faculty, and Admin accounts (no passwords).`,
            action: exportUsersDirectory,
          },
          {
            title: "System Activity Audit CSV",
            desc: `Complete history of ${data.activityLogs.length} logged system actions.`,
            action: exportAuditLogs,
          },
        ].map((r) => (
          <div key={r.title} className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${t.cardBg}`}>
            <div>
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className={`text-sm font-bold ${t.heading}`}>{r.title}</h3>
              <p className={`mt-1.5 text-xs ${t.mutedText}`}>{r.desc}</p>
            </div>
            <button
              type="button"
              onClick={r.action}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
            >
              <FileDown className="w-3.5 h-3.5" />
              Download CSV
            </button>
          </div>
        ))}
      </div>

      <ChartCard title="Executive Summary Snapshot" subtitle={`Rule Engine ${data.rules.version}`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          {[
            { label: "Registered Students", val: data.summary.totalRegisteredStudents },
            { label: "Faculty Members", val: data.summary.totalFaculty },
            { label: "High Support Priority", val: data.summary.highSupport },
            { label: "Institution Avg Marks", val: `${data.summary.avgMarks}%` },
          ].map((k) => (
            <div key={k.label} className={`rounded-xl border p-4 ${t.subCardBg}`}>
              <p className={t.mutedText}>{k.label}</p>
              <p className={`mt-1 text-2xl font-bold ${t.heading}`}>{k.val}</p>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
