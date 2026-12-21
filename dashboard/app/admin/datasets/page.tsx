"use client";

import React, { useState } from "react";
import { Database, Trash2, CheckCircle2, FileSpreadsheet } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  PriorityBadge,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function AdminDatasetsPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load datasets."} onRetry={reload} />;

  const handleDeleteRecord = async (studentId: string) => {
    if (!confirm(`Remove academic record ${studentId}? This action is logged in the audit trail.`)) {
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await fetch(`/api/admin/datasets?studentId=${encodeURIComponent(studentId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice(`Removed record ${studentId}.`);
      await reload();
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dataset Management"
        description="Inspect uploaded CSV dataset history and maintain stored academic records."
      />

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <ChartCard title={`Dataset Upload History (${data.datasets.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Dataset</th>
                <th className="text-left px-4 py-3 font-semibold">Uploaded By</th>
                <th className="text-left px-4 py-3 font-semibold">Rows</th>
                <th className="text-left px-4 py-3 font-semibold">Valid / Errors</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-left px-4 py-3 font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {data.datasets.map((ds) => (
                <tr key={ds.id} className={t.tableHover}>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <p className={`font-semibold ${t.heading}`}>{ds.filename}</p>
                        <p className={`text-[10px] font-mono ${t.subtleText}`}>{ds.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">{ds.uploaderName}</td>
                  <td className="px-4 py-3.5">{ds.rowCount}</td>
                  <td className="px-4 py-3.5">
                    <span className="text-emerald-400 font-semibold">{ds.validCount}</span> /{" "}
                    <span className="text-rose-400 font-semibold">{ds.errorCount}</span>
                  </td>
                  <td className="px-4 py-3.5 capitalize">{ds.status}</td>
                  <td className={`px-4 py-3.5 ${t.mutedText}`}>
                    {new Date(ds.uploadedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <ChartCard
        title={`Stored Academic Records (${data.students.length})`}
        subtitle="Administrative maintenance — deletions are permanently audited"
        action={
          <span className={`inline-flex items-center gap-1.5 text-xs ${t.mutedText}`}>
            <Database className="w-3.5 h-3.5" />
            Anonymized Store
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Student ID</th>
                <th className="text-left px-4 py-3 font-semibold">Cohort</th>
                <th className="text-left px-4 py-3 font-semibold">Att. / Marks / Assign.</th>
                <th className="text-left px-4 py-3 font-semibold">Priority</th>
                <th className="text-left px-4 py-3 font-semibold">Updated By</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {data.students.map((s) => (
                <tr key={s.id} className={t.tableHover}>
                  <td className={`px-4 py-3 font-mono font-bold ${t.heading}`}>{s.id}</td>
                  <td className="px-4 py-3">{s.cohort}</td>
                  <td className="px-4 py-3">
                    {s.attendance}% / {s.examMarks}% / {s.assignmentCompletion}%
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={s.priority} />
                  </td>
                  <td className={`px-4 py-3 ${t.mutedText}`}>{s.updatedBy || "System"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteRecord(s.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-[11px] font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
