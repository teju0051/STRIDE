"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { HeartHandshake, Plus, CheckCircle2, AlertCircle } from "lucide-react";
import { MentoringRecord, MentoringStatus } from "@/types";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

function MentoringInner() {
  const searchParams = useSearchParams();
  const { t } = useDashboardTheme();

  const [records, setRecords] = useState<MentoringRecord[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [studentId, setStudentId] = useState(searchParams.get("studentId") || "STU-104");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [concern, setConcern] = useState("");
  const [suggestedAction, setSuggestedAction] = useState("");
  const [status, setStatus] = useState<MentoringStatus>("Pending");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    const res = await fetch("/api/faculty/mentoring", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to load mentoring records.");
    }
    return json as { records: MentoringRecord[]; studentIds: string[] };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchRecords();
      setRecords(json.records);
      setStudentIds(json.studentIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }, [fetchRecords]);

  useEffect(() => {
    let cancelled = false;
    fetchRecords()
      .then((json) => {
        if (!cancelled) {
          setRecords(json.records);
          setStudentIds(json.studentIds);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load records.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchRecords]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/faculty/mentoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, date, concern, suggestedAction, status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save record.");
      setConcern("");
      setSuggestedAction("");
      setNotice(`Mentoring record saved for ${studentId} and shared as a student notification.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: MentoringStatus) => {
    await fetch("/api/faculty/mentoring", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    await load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mentoring Records"
        description="Track faculty check-ins, academic concerns, suggested actions, and follow-up status."
      />

      {error && <ErrorBanner message={error} onRetry={load} />}

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <ChartCard title="Log New Mentoring Record" subtitle="Automatically notifies the linked student account">
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>Student ID</label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border outline-none ${t.inputBg}`}
                >
                  {studentIds.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>Mentoring Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>Follow-up Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as MentoringStatus)}
                    className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>Academic Concern</label>
                <textarea
                  rows={3}
                  required
                  value={concern}
                  onChange={(e) => setConcern(e.target.value)}
                  placeholder="Describe attendance, marks, or assignment barriers..."
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border outline-none ${t.inputBg}`}
                />
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1.5 ${t.bodyText}`}>Suggested Action</label>
                <textarea
                  rows={2}
                  required
                  value={suggestedAction}
                  onChange={(e) => setSuggestedAction(e.target.value)}
                  placeholder="e.g. Attend peer study clinic twice weekly"
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border outline-none ${t.inputBg}`}
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {saving ? "Saving..." : "Save Mentoring Record"}
              </button>
            </form>
          </ChartCard>
        </div>

        <div className="lg:col-span-7">
          <ChartCard title={`Mentoring History (${records.length})`} subtitle="Update follow-up status directly from any card">
            <div className="space-y-3">
              {records.map((rec) => (
                <div key={rec.id} className={`rounded-xl border p-4 space-y-2 ${t.subCardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HeartHandshake className="w-4 h-4 text-[#ff6b5a]" />
                      <span className={`font-mono text-xs font-bold ${t.heading}`}>{rec.studentId}</span>
                      <span className={`text-[10px] ${t.subtleText}`}>• {rec.date} • {rec.facultyName}</span>
                    </div>
                    <select
                      value={rec.status}
                      onChange={(e) => handleStatusChange(rec.id, e.target.value as MentoringStatus)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${t.inputBg}`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                  <p className={`text-xs ${t.bodyText}`}>{rec.concern}</p>
                  <p className={`text-xs ${t.mutedText}`}>
                    <strong>Suggested Action:</strong> {rec.suggestedAction}
                  </p>
                </div>
              ))}
              {records.length === 0 && (
                <div className={`py-10 text-center text-xs flex flex-col items-center gap-2 ${t.mutedText}`}>
                  <AlertCircle className="w-6 h-6" />
                  No mentoring records logged yet.
                </div>
              )}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}

export default function FacultyMentoringPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <MentoringInner />
    </Suspense>
  );
}
