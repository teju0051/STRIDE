"use client";

import React from "react";
import { FileDown, FileSpreadsheet, Printer, ShieldCheck } from "lucide-react";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import { downloadCsvFile } from "@/lib/csvUtils";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function FacultyReportsPage() {
  const { data, loading, error, reload } = useFacultyData();
  const { t } = useDashboardTheme();

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load reports."} onRetry={reload} />;

  const { students, analytics, rules } = data;

  const exportFullStudents = () => {
    downloadCsvFile(
      "stride-analyzed-student-records.csv",
      [
        "Student_ID",
        "Cohort",
        "Attendance_%",
        "Exam_Marks_%",
        "Assignment_Completion_%",
        "Recent_Tests",
        "Trend_Delta",
        "Support_Priority",
        "Risk_Index",
        "Reasons",
        "Suggested_Action",
      ],
      students.map((s) => [
        s.id,
        s.cohort,
        s.attendance,
        s.examMarks,
        s.assignmentCompletion,
        s.recentTests.join(" / "),
        s.trendDelta,
        `${s.priority} Support Priority`,
        s.riskScore,
        s.reasons.join("; "),
        s.suggestedAction,
      ]),
    );
  };

  const exportPrioritySummary = () => {
    downloadCsvFile(
      "stride-support-priority-summary.csv",
      ["Category", "Student_Count", "Percentage", "Rule_Version"],
      analytics.priorityDistribution.map((entry) => [
        entry.name,
        entry.value,
        `${analytics.total ? Math.round((entry.value / analytics.total) * 100) : 0}%`,
        rules.version,
      ]),
    );
  };

  const exportSubjectReport = () => {
    downloadCsvFile(
      "stride-subject-performance-report.csv",
      ["Code", "Subject", "Students", "Avg_Attendance_%", "Avg_Marks_%", "Avg_Assignments_%", "High_Risk_Count"],
      analytics.subjects.map((sub) => [
        sub.code,
        sub.name,
        sub.studentCount,
        sub.avgAttendance,
        sub.avgMarks,
        sub.avgAssignments,
        sub.highCount,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Downloads"
        description="Export analysed student records, priority summaries, and print-ready academic reports."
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
            title: "Analysed Student Records",
            desc: `Full CSV export of ${students.length} students with support priorities, risk index, reasons, and mentoring actions.`,
            action: exportFullStudents,
            btn: "Download CSV",
          },
          {
            title: "Support Priority Summary",
            desc: `Compact distribution summary (High: ${analytics.high}, Moderate: ${analytics.moderate}, Low: ${analytics.low}) under rules ${rules.version}.`,
            action: exportPrioritySummary,
            btn: "Export Summary CSV",
          },
          {
            title: "Subject Performance Report",
            desc: `Aggregated averages and risk counts across all ${analytics.subjects.length} tracked subjects.`,
            action: exportSubjectReport,
            btn: "Download Subjects CSV",
          },
        ].map((card) => (
          <div key={card.title} className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${t.cardBg}`}>
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#E5252A]/15 text-[#ff6b5a] flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <h3 className={`text-sm font-bold ${t.heading}`}>{card.title}</h3>
              <p className={`mt-1.5 text-xs leading-relaxed ${t.mutedText}`}>{card.desc}</p>
            </div>
            <button
              type="button"
              onClick={card.action}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
            >
              <FileDown className="w-3.5 h-3.5" />
              {card.btn}
            </button>
          </div>
        ))}
      </div>

      {/* Printable Preview */}
      <ChartCard
        title="Academic Performance Executive Preview"
        subtitle={`Generated live • Rule Engine ${rules.version} • Anonymized records only`}
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
          {[
            { label: "Total Students", value: analytics.total },
            { label: "Avg Attendance", value: `${analytics.avgAttendance}%` },
            { label: "Avg Exam Marks", value: `${analytics.avgMarks}%` },
            { label: "Requiring Support", value: analytics.requiringSupport },
          ].map((k) => (
            <div key={k.label} className={`rounded-xl border p-4 ${t.subCardBg}`}>
              <p className={`text-[11px] ${t.mutedText}`}>{k.label}</p>
              <p className={`mt-1 text-xl font-bold ${t.heading}`}>{k.value}</p>
            </div>
          ))}
        </div>
        <div className={`rounded-xl border p-4 flex items-center gap-3 text-xs ${t.subCardBg} ${t.mutedText}`}>
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>
            Decision-Support Notice: All exports contain anonymized identifiers only and are designed to guide proactive faculty mentoring rather than automated academic penalties.
          </span>
        </div>
      </ChartCard>
    </div>
  );
}
