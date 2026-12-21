"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, AlertTriangle, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  PriorityBadge,
  StudentDetailModal,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { ClassifiedStudent, SupportPriority } from "@/types";

export default function FacultyPriorityPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useFacultyData();
  const { t } = useDashboardTheme();
  const [tab, setTab] = useState<SupportPriority>("High");
  const [selected, setSelected] = useState<ClassifiedStudent | null>(null);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load priorities."} onRetry={reload} />;

  const { rules, students, analytics } = data;
  const group = students.filter((s) => s.priority === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Priority Analysis"
        description="Transparent IF-THEN classification rules and plain-English reasoning for every student."
      />

      {/* Active Rule Thresholds Card */}
      <ChartCard
        title={`Active Classification Rules (${rules.version})`}
        subtitle={`Configured by ${rules.updatedBy} • Thresholds are managed by Administrators`}
        action={
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] border ${t.subCardBg} ${t.mutedText}`}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Rule-Based Engine
          </span>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
            <div className="flex items-center gap-2 font-semibold text-[#ff6b5a] mb-2">
              <ShieldAlert className="w-4 h-4" />
              High Support Priority
            </div>
            <ul className={`space-y-1 ${t.mutedText}`}>
              <li>• Attendance &lt; {rules.highAttendanceCutoff}%</li>
              <li>• OR Exam Marks &lt; {rules.highMarksCutoff}%</li>
              <li>• OR Assignments &lt; {rules.highAssignmentCutoff}% + declining trend</li>
              <li>• OR 2+ critical indicators together</li>
            </ul>
          </div>
          <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
            <div className="flex items-center gap-2 font-semibold text-amber-400 mb-2">
              <AlertTriangle className="w-4 h-4" />
              Moderate Support Priority
            </div>
            <ul className={`space-y-1 ${t.mutedText}`}>
              <li>• Attendance &lt; {rules.moderateAttendanceCutoff}%</li>
              <li>• OR Exam Marks &lt; {rules.moderateMarksCutoff}%</li>
              <li>• OR Assignments &lt; {rules.moderateAssignmentCutoff}%</li>
              <li>• OR declining 3-test trend (&ge; {rules.declineDropThreshold}% drop)</li>
            </ul>
          </div>
          <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
            <div className="flex items-center gap-2 font-semibold text-emerald-400 mb-2">
              <CheckCircle2 className="w-4 h-4" />
              Low Support Priority
            </div>
            <ul className={`space-y-1 ${t.mutedText}`}>
              <li>• Attendance &ge; {rules.moderateAttendanceCutoff}%</li>
              <li>• AND Exam Marks &ge; {rules.moderateMarksCutoff}%</li>
              <li>• AND Assignments &ge; {rules.moderateAssignmentCutoff}%</li>
              <li>• AND no declining trend alert</li>
            </ul>
          </div>
        </div>
      </ChartCard>

      {/* Group Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "High" as const, count: analytics.high },
            { id: "Moderate" as const, count: analytics.moderate },
            { id: "Low" as const, count: analytics.low },
          ]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
              tab === item.id ? t.activeNav : t.btnGhost
            }`}
          >
            {item.id} Support Priority ({item.count})
          </button>
        ))}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {group.map((s) => (
          <div key={s.id} className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${t.cardBg}`}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className={`font-mono text-sm font-bold ${t.heading}`}>{s.id}</p>
                  <p className={`text-[11px] ${t.subtleText}`}>
                    {s.cohort} • Risk Index {s.riskScore}/100
                  </p>
                </div>
                <PriorityBadge priority={s.priority} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className={`rounded-lg border p-2 ${t.subCardBg}`}>
                  <p className={`text-[10px] ${t.subtleText}`}>Att.</p>
                  <p className={`font-bold ${t.heading}`}>{s.attendance}%</p>
                </div>
                <div className={`rounded-lg border p-2 ${t.subCardBg}`}>
                  <p className={`text-[10px] ${t.subtleText}`}>Marks</p>
                  <p className={`font-bold ${t.heading}`}>{s.examMarks}%</p>
                </div>
                <div className={`rounded-lg border p-2 ${t.subCardBg}`}>
                  <p className={`text-[10px] ${t.subtleText}`}>Assign.</p>
                  <p className={`font-bold ${t.heading}`}>{s.assignmentCompletion}%</p>
                </div>
              </div>

              <div className="mt-3 space-y-1">
                {s.reasons.map((r) => (
                  <p key={r} className={`text-xs flex items-start gap-1.5 ${t.mutedText}`}>
                    <span className="w-1 h-1 rounded-full bg-current mt-1.5 shrink-0" />
                    {r}
                  </p>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelected(s)}
                className={`flex-1 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
              >
                View Details
              </button>
              <button
                type="button"
                onClick={() => router.push(`/faculty/mentoring?studentId=${encodeURIComponent(s.id)}`)}
                className="flex-1 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer"
              >
                Log Mentoring
              </button>
            </div>
          </div>
        ))}
        {group.length === 0 && (
          <div className={`col-span-full rounded-2xl border p-10 text-center text-xs ${t.cardBg} ${t.mutedText}`}>
            No students currently in the {tab} Support Priority category.
          </div>
        )}
      </div>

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
