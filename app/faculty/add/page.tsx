"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { UserPlus, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { classifyStudent, DEFAULT_RULES } from "@/lib/ruleEngine";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import {
  ChartCard,
  PageHeader,
  PriorityBadge,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function FacultyAddStudentPage() {
  const { data } = useFacultyData();
  const { t } = useDashboardTheme();

  const [id, setId] = useState("");
  const [cohort, setCohort] = useState("CS-101");
  const [subject, setSubject] = useState("");
  const [attendance, setAttendance] = useState("70");
  const [examMarks, setExamMarks] = useState("58");
  const [assignmentCompletion, setAssignmentCompletion] = useState("65");
  const [test1, setTest1] = useState("70");
  const [test2, setTest2] = useState("64");
  const [test3, setTest3] = useState("58");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeRules = data?.rules || DEFAULT_RULES;

  const preview = useMemo(() => {
    const num = (v: string) => Math.max(0, Math.min(100, Number(v) || 0));
    return classifyStudent(
      {
        id: id.trim().toUpperCase() || "STU-PREVIEW",
        cohort,
        attendance: num(attendance),
        examMarks: num(examMarks),
        assignmentCompletion: num(assignmentCompletion),
        recentTests: [num(test1), num(test2), num(test3)],
        subjects: [],
        mentoringNotes: [],
      },
      activeRules,
    );
  }, [id, cohort, attendance, examMarks, assignmentCompletion, test1, test2, test3, activeRules]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const res = await fetch("/api/faculty/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          cohort,
          subject,
          attendance: Number(attendance),
          examMarks: Number(examMarks),
          assignmentCompletion: Number(assignmentCompletion),
          test1: Number(test1),
          test2: Number(test2),
          test3: Number(test3),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save student.");
      setSuccess(
        `${json.updated ? "Updated" : "Saved"} ${json.student.id} — classified as ${json.student.priority} Support Priority.`,
      );
      setId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add Student Manually"
        description="Enter anonymized student performance data and preview the rule-based support priority before saving."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <ChartCard title="Student Academic Record Form" subtitle="All percentages must be between 0 and 100">
            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {success}
                </span>
                <Link href="/faculty/students" className="inline-flex items-center gap-1 font-semibold underline">
                  View Records <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>
                    Student ID *
                  </label>
                  <input
                    required
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    placeholder="e.g. STU-210"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>
                    Cohort / Section
                  </label>
                  <input
                    value={cohort}
                    onChange={(e) => setCohort(e.target.value)}
                    placeholder="CS-101"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none ${t.inputBg}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>
                  Subject (Optional)
                </label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Leave blank to generate standard 4-subject breakdown"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none ${t.inputBg}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>
                    Attendance % *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={attendance}
                    onChange={(e) => setAttendance(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>
                    Exam Marks % *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={examMarks}
                    onChange={(e) => setExamMarks(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>
                    Assignments % *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={assignmentCompletion}
                    onChange={(e) => setAssignmentCompletion(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none ${t.inputBg}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-2">
                {[
                  { label: "Test 1 %", value: test1, set: setTest1 },
                  { label: "Test 2 %", value: test2, set: setTest2 },
                  { label: "Test 3 %", value: test3, set: setTest3 },
                ].map((f) => (
                  <div key={f.label}>
                    <label className={`block text-[11px] font-medium mb-1.5 ${t.mutedText}`}>
                      {f.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={f.value}
                      onChange={(e) => f.set(e.target.value)}
                      className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`}
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Student Record"}
                </button>
              </div>
            </form>
          </ChartCard>
        </div>

        {/* Live Rule Preview */}
        <div className="lg:col-span-5">
          <ChartCard
            title="Live Classification Preview"
            subtitle={`Evaluated using Rule Engine ${activeRules.version}`}
          >
            <div className="space-y-4">
              <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`font-mono text-sm font-bold ${t.heading}`}>
                    {preview.id}
                  </span>
                  <PriorityBadge priority={preview.priority} full />
                </div>
                <p className={`text-xs leading-relaxed ${t.bodyText}`}>
                  {preview.summaryReason}
                </p>
              </div>

              <div>
                <p className={`text-xs font-semibold mb-2 ${t.heading}`}>
                  Triggered Reasons
                </p>
                <ul className="space-y-1.5">
                  {preview.reasons.map((r) => (
                    <li key={r} className={`text-xs flex items-center gap-2 ${t.mutedText}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E5252A]" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`rounded-xl border p-4 ${t.subCardBg}`}>
                <p className={`text-[11px] font-semibold ${t.heading}`}>
                  Suggested Action
                </p>
                <p className={`mt-1 text-xs ${t.mutedText}`}>
                  {preview.suggestedAction}
                </p>
              </div>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
