"use client";

import React, { useState } from "react";
import { Bell, CheckCheck, CalendarCheck, ClipboardList, HeartHandshake, TrendingUp } from "lucide-react";
import { useStudentData } from "../../components/student/useStudentData";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { NotificationCategory } from "@/types";

const CATEGORY_ICON: Record<NotificationCategory, React.ElementType> = {
  performance: TrendingUp,
  attendance: CalendarCheck,
  assignment: ClipboardList,
  mentoring: HeartHandshake,
  system: Bell,
};

export default function StudentNotificationsPage() {
  const { data, loading, error, reload } = useStudentData();
  const { t } = useDashboardTheme();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Error loading notifications."} onRetry={reload} />;

  const visible = data.notifications.filter((n) =>
    filter === "all" ? true : !n.read,
  );
  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const markOne = async (id: string, read: boolean) => {
    setBusy(true);
    await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read }),
    });
    await reload();
    setBusy(false);
  };

  const markAllRead = async () => {
    setBusy(true);
    await fetch("/api/student/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    await reload();
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Academic performance updates, attendance alerts, assignment reminders, and faculty mentoring notes."
        actions={
          unreadCount > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={markAllRead}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read ({unreadCount})
            </button>
          )
        }
      />

      <div className="flex items-center gap-2">
        {(["all", "unread"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer capitalize ${
              filter === tab ? t.activeNav : t.btnGhost
            }`}
          >
            {tab}
            {tab === "unread" ? ` (${unreadCount})` : ` (${data.notifications.length})`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="All caught up!"
          description="You have no notifications matching this filter right now."
          icon={Bell}
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => {
            const Icon = CATEGORY_ICON[n.category] || Bell;
            return (
              <div
                key={n.id}
                className={`rounded-2xl border p-5 flex items-start gap-4 transition ${t.cardBg} ${
                  !n.read ? "border-l-4 border-l-[#E5252A]" : ""
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#E5252A]/15 text-[#ff6b5a] flex items-center justify-center shrink-0">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className={`text-sm font-semibold ${t.heading}`}>{n.title}</h3>
                    <span className={`text-[11px] capitalize ${t.subtleText}`}>
                      {n.category} • {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className={`mt-1.5 text-xs leading-relaxed ${t.mutedText}`}>
                    {n.message}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => markOne(n.id, !n.read)}
                    className="mt-2.5 text-[11px] font-semibold text-[#ff6b5a] hover:underline cursor-pointer"
                  >
                    {n.read ? "Mark as unread" : "Mark as read"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
