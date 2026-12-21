"use client";

import React, { useMemo, useState } from "react";
import { SlidersHorizontal, Save, RotateCcw, CheckCircle2 } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  classifyAllStudents,
  computeCohortAnalytics,
  DEFAULT_RULES,
} from "@/lib/ruleEngine";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { RuleConfig } from "@/types";

export default function AdminSettingsPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();

  const [draftOverride, setDraftOverride] = useState<RuleConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const draft = draftOverride ?? data?.rules ?? DEFAULT_RULES;
  const setDraft = (updater: RuleConfig | ((prev: RuleConfig) => RuleConfig)) => {
    setDraftOverride((prev) => {
      const base = prev ?? data?.rules ?? DEFAULT_RULES;
      return typeof updater === "function" ? updater(base) : updater;
    });
  };

  const previewAnalytics = useMemo(() => {
    if (!data) return null;
    const reclassified = classifyAllStudents(data.students, draft);
    return computeCohortAnalytics(reclassified);
  }, [data, draft]);

  if (loading) return <LoadingState />;
  if (error || !data || !previewAnalytics) {
    return <ErrorBanner message={error || "Failed to load settings."} onRetry={reload} />;
  }

  const saveRules = async () => {
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/admin/rules", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const json = await res.json();
    if (res.ok) {
      setDraftOverride(null);
      setNotice(`Saved Rule Engine ${json.rules.version}! All Student, Faculty, and Admin dashboards now reflect these thresholds.`);
      await reload();
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Rule Engine"
        description={`Adjust transparent IF-THEN classification cutoffs (Current: ${data.rules.version}). Preview impact live before saving.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setDraft(DEFAULT_RULES)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={saveRules}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Publishing..." : "Save & Reclassify All"}
            </button>
          </>
        }
      />

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <ChartCard
            title="High Support Priority Cutoffs"
            subtitle="Students below any High cutoff trigger urgent mentoring review"
            action={<SlidersHorizontal className="w-4 h-4 text-[#ff6b5a]" />}
          >
            <div className="space-y-5 text-xs">
              {[
                { key: "highAttendanceCutoff" as const, label: "Attendance Below %" },
                { key: "highMarksCutoff" as const, label: "Examination Marks Below %" },
                { key: "highAssignmentCutoff" as const, label: "Assignment Completion Below %" },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between mb-1.5">
                    <span className={t.bodyText}>{s.label}</span>
                    <span className="font-mono font-bold text-[#ff6b5a]">{draft[s.key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={85}
                    value={draft[s.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [s.key]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#E5252A] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </ChartCard>

          <ChartCard
            title="Moderate Support Priority Cutoffs"
            subtitle="Students between High and Moderate cutoffs receive supportive check-in flags"
          >
            <div className="space-y-5 text-xs">
              {[
                { key: "moderateAttendanceCutoff" as const, label: "Attendance Below %" },
                { key: "moderateMarksCutoff" as const, label: "Examination Marks Below %" },
                { key: "moderateAssignmentCutoff" as const, label: "Assignment Completion Below %" },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between mb-1.5">
                    <span className={t.bodyText}>{s.label}</span>
                    <span className="font-mono font-bold text-amber-400">{draft[s.key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={95}
                    value={draft[s.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [s.key]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              ))}

              <div className={`pt-4 border-t flex items-center justify-between ${t.border}`}>
                <div>
                  <p className={`font-semibold ${t.heading}`}>Flag Declining 3-Test Trend</p>
                  <p className={`text-[11px] ${t.mutedText}`}>
                    Detect consecutive drops across recent assessments
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.flagDecliningTrend}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      flagDecliningTrend: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#E5252A] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1.5">
                  <span className={t.bodyText}>Minimum Sharp Drop %</span>
                  <span className={`font-mono font-bold ${t.heading}`}>{draft.declineDropThreshold}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={draft.declineDropThreshold}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      declineDropThreshold: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-indigo-400 cursor-pointer"
                />
              </div>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <ChartCard
            title="Live Reclassification Preview"
            subtitle="Projected impact across all stored students before saving"
          >
            <div className="space-y-3 text-xs">
              {[
                {
                  label: "High Support Priority",
                  next: previewAnalytics.high,
                  prev: data.analytics.high,
                  cls: "text-[#ff6b5a]",
                },
                {
                  label: "Moderate Support Priority",
                  next: previewAnalytics.moderate,
                  prev: data.analytics.moderate,
                  cls: "text-amber-400",
                },
                {
                  label: "Low Support Priority",
                  next: previewAnalytics.low,
                  prev: data.analytics.low,
                  cls: "text-emerald-400",
                },
              ].map((row) => {
                const diff = row.next - row.prev;
                return (
                  <div
                    key={row.label}
                    className={`rounded-xl border p-4 flex items-center justify-between ${t.subCardBg}`}
                  >
                    <div>
                      <p className={`font-semibold ${row.cls}`}>{row.label}</p>
                      <p className={`text-[11px] ${t.mutedText}`}>Current: {row.prev}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-2xl font-bold ${t.heading}`}>{row.next}</p>
                      <p className={`text-[11px] font-mono ${diff === 0 ? t.subtleText : diff > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                        {diff === 0 ? "No change" : `${diff > 0 ? "+" : ""}${diff}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
