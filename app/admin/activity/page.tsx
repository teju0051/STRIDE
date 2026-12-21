"use client";

import React, { useState } from "react";
import { Activity, Search } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function AdminActivityPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();
  const [search, setSearch] = useState("");

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load activity logs."} onRetry={reload} />;

  const q = search.trim().toLowerCase();
  const logs = data.activityLogs.filter(
    (l) =>
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q) ||
      (l.target || "").toLowerCase().includes(q),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Activity"
        description="Append-only institutional audit log covering logins, dataset uploads, record updates, and user changes."
      />

      <ChartCard title={`Audit Events (${logs.length})`}>
        <div className="relative mb-5">
          <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${t.subtleText}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by action, user, email, or details..."
            className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`}
          />
        </div>

        <div className="space-y-2.5">
          {logs.map((log) => (
            <div
              key={log.id}
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${t.subCardBg}`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-mono text-[11px] font-bold ${t.heading}`}>
                      {log.action}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] capitalize bg-white/[0.06] ${t.mutedText}`}>
                      {log.actorRole}
                    </span>
                    <span className={t.bodyText}>{log.actorName}</span>
                  </div>
                  <p className={`mt-1 text-xs ${t.mutedText}`}>{log.details}</p>
                </div>
              </div>
              <span className={`text-[11px] shrink-0 ${t.subtleText}`}>
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
          {logs.length === 0 && (
            <p className={`py-8 text-center text-xs ${t.mutedText}`}>
              No matching audit events found.
            </p>
          )}
        </div>
      </ChartCard>
    </div>
  );
}
