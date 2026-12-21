"use client";

import React, { useMemo, useState } from "react";
import { Search, UserPlus, Power, CheckCircle2, AlertCircle, X } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  PriorityBadge,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { PublicUserAccount } from "@/types";

export default function AdminStudentsPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();

  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cohort, setCohort] = useState("CS-101");
  const [studentId, setStudentId] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const studentAccounts = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.users
      .filter((u) => u.role === "student")
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.studentId || "").toLowerCase().includes(q) ||
          (u.cohort || "").toLowerCase().includes(q),
      );
  }, [data, search]);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load students."} onRetry={reload} />;

  const handleToggleStatus = async (user: PublicUserAccount) => {
    setBusy(true);
    setNotice(null);
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: user.uid,
        status: user.status === "active" ? "inactive" : "active",
      }),
    });
    setNotice(`${user.name} is now ${user.status === "active" ? "inactive" : "active"}.`);
    await reload();
    setBusy(false);
  };

  const handleCohortChange = async (user: PublicUserAccount, nextCohort: string) => {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid: user.uid, cohort: nextCohort }),
    });
    await reload();
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          role: "student",
          cohort,
          studentId: studentId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to add student.");
      setShowAdd(false);
      setName("");
      setEmail("");
      setStudentId("");
      setNotice(`Created student account for ${json.user.name} (${json.user.studentId}).`);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Students"
        description="Search registered students, assign academic cohorts, and activate or deactivate accounts."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Student Account
          </button>
        }
      />

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <ChartCard title={`Registered Student Accounts (${studentAccounts.length})`}>
        <div className="relative mb-5">
          <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${t.subtleText}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, Student ID, or cohort..."
            className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Student</th>
                <th className="text-left px-4 py-3 font-semibold">Student ID</th>
                <th className="text-left px-4 py-3 font-semibold">Cohort</th>
                <th className="text-left px-4 py-3 font-semibold">Support Priority</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {studentAccounts.map((u) => {
                const rec = data.students.find((s) => s.id === u.studentId);
                return (
                  <tr key={u.uid} className={t.tableHover}>
                    <td className="px-4 py-3.5">
                      <p className={`font-semibold ${t.heading}`}>{u.name}</p>
                      <p className={`text-[11px] ${t.mutedText}`}>{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold">{u.studentId || "—"}</td>
                    <td className="px-4 py-3.5">
                      <select
                        value={u.cohort || "CS-101"}
                        onChange={(e) => handleCohortChange(u, e.target.value)}
                        className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${t.inputBg}`}
                      >
                        {["CS-101", "CS-102", "CS-103", "DS-201"].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      {rec ? <PriorityBadge priority={rec.priority} /> : <span className={t.subtleText}>Unlinked</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          u.status === "active"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-neutral-500/20 text-neutral-400"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleStatus(u)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${t.btnGhost}`}
                      >
                        <Power className="w-3 h-3" />
                        {u.status === "active" ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.cardBg}`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-base font-bold ${t.heading}`}>Add Student Account</h3>
              <button type="button" onClick={() => setShowAdd(false)} className={`p-1.5 rounded-lg border ${t.btnGhost}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && (
              <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}
            <form onSubmit={handleAddStudent} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Full Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Email *</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Student ID (optional)</label>
                  <input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Auto-assigned" className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Cohort</label>
                  <select value={cohort} onChange={(e) => setCohort(e.target.value)} className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`}>
                    {["CS-101", "CS-102", "CS-103", "DS-201"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className={`text-[10px] ${t.subtleText}`}>Default initial password: <code>Stride@2026</code></p>
              <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer">
                {busy ? "Creating..." : "Create Student Account"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
