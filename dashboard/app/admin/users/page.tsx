"use client";

import React, { useState } from "react";
import { ShieldCheck, Power } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { PublicUserAccount, UserRole } from "@/types";

export default function AdminUsersPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load users."} onRetry={reload} />;

  const users = data.users.filter((u) =>
    roleFilter === "all" ? true : u.role === roleFilter,
  );

  const toggleStatus = async (u: PublicUserAccount) => {
    setBusy(true);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: u.uid,
        status: u.status === "active" ? "inactive" : "active",
      }),
    });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || "Could not update account.");
    }
    await reload();
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management & RBAC Matrix"
        description="Unified directory of Student, Faculty, and Admin accounts with server-enforced permissions."
      />

      <div className="flex flex-wrap gap-2">
        {(["all", "student", "faculty", "admin"] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
              roleFilter === r ? t.activeNav : t.btnGhost
            }`}
          >
            {r} ({r === "all" ? data.users.length : data.users.filter((u) => u.role === r).length})
          </button>
        ))}
      </div>

      <ChartCard title={`All Users (${users.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">User</th>
                <th className="text-left px-4 py-3 font-semibold">Role</th>
                <th className="text-left px-4 py-3 font-semibold">Identifier</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {users.map((u) => (
                <tr key={u.uid} className={t.tableHover}>
                  <td className="px-4 py-3">
                    <p className={`font-semibold ${t.heading}`}>{u.name}</p>
                    <p className={`text-[11px] ${t.mutedText}`}>{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                        u.role === "admin"
                          ? "bg-indigo-500/15 text-indigo-400"
                          : u.role === "faculty"
                            ? "bg-[#E5252A]/15 text-[#ff7066]"
                            : "bg-emerald-500/15 text-emerald-400"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px]">{u.studentId || u.facultyId || "ADMIN"}</td>
                  <td className="px-4 py-3 capitalize">{u.status}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => toggleStatus(u)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${t.btnGhost}`}
                    >
                      <Power className="w-3 h-3" />
                      {u.status === "active" ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      <ChartCard
        title="Server-Enforced Role Permissions Matrix"
        subtitle="Validated inside Next.js Proxy, Server Component layouts, and every API route handler"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Capability</th>
                <th className="text-center px-4 py-3 font-semibold">Student</th>
                <th className="text-center px-4 py-3 font-semibold">Faculty</th>
                <th className="text-center px-4 py-3 font-semibold">Admin</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {[
                ["View own academic performance & support reason", "✅", "—", "—"],
                ["Upload CSV & manually add student records", "❌", "✅", "—"],
                ["View cohort analytics & mentoring records", "❌", "✅", "✅"],
                ["Manage student & faculty accounts", "❌", "❌", "✅"],
                ["Modify live Rule Engine thresholds", "❌", "❌", "✅"],
                ["View audit activity logs & delete records", "❌", "❌", "✅"],
              ].map(([cap, st, fa, ad]) => (
                <tr key={cap}>
                  <td className={`px-4 py-3 font-medium flex items-center gap-2 ${t.bodyText}`}>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {cap}
                  </td>
                  <td className="px-4 py-3 text-center">{st}</td>
                  <td className="px-4 py-3 text-center">{fa}</td>
                  <td className="px-4 py-3 text-center">{ad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
