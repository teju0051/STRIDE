"use client";

import React, { useState } from "react";
import { UserPlus, Power, CheckCircle2, AlertCircle, X, BookOpen } from "lucide-react";
import { useAdminData } from "../../components/admin/useAdminData";
import {
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { PublicUserAccount } from "@/types";

export default function AdminFacultyPage() {
  const { data, loading, error, reload } = useAdminData();
  const { t } = useDashboardTheme();

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Computer Science");
  const [subjects, setSubjects] = useState("Data Structures, Algorithms");
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load faculty."} onRetry={reload} />;

  const faculty = data.users.filter((u) => u.role === "faculty");

  const handleToggle = async (u: PublicUserAccount) => {
    setBusy(true);
    setNotice(null);
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: u.uid,
        status: u.status === "active" ? "inactive" : "active",
      }),
    });
    setNotice(`${u.name} is now ${u.status === "active" ? "inactive" : "active"}.`);
    await reload();
    setBusy(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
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
          role: "faculty",
          department,
          assignedSubjects: subjects,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to create faculty account.");
      setShowAdd(false);
      setName("");
      setEmail("");
      setNotice(`Added faculty member ${json.user.name} (${json.user.facultyId}).`);
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to add faculty.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Faculty"
        description="Provision faculty accounts, review assigned subjects, and control account activation."
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Faculty Member
          </button>
        }
      />

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {faculty.map((f) => (
          <div key={f.uid} className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${t.cardBg}`}>
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className={`text-sm font-bold truncate ${t.heading}`}>{f.name}</h3>
                  <p className={`text-xs truncate ${t.mutedText}`}>{f.email}</p>
                  <p className={`text-[11px] mt-1 ${t.subtleText}`}>
                    {f.facultyId || "FAC"} • {f.department || "General"}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold capitalize shrink-0 ${
                    f.status === "active"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-neutral-500/20 text-neutral-400"
                  }`}
                >
                  {f.status}
                </span>
              </div>

              <div className="mt-4">
                <p className={`text-[11px] font-medium flex items-center gap-1.5 mb-2 ${t.mutedText}`}>
                  <BookOpen className="w-3.5 h-3.5" />
                  Assigned Subjects
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(f.assignedSubjects || []).map((s) => (
                    <span
                      key={s}
                      className={`px-2 py-0.5 rounded-md border text-[10px] ${t.subCardBg} ${t.bodyText}`}
                    >
                      {s}
                    </span>
                  ))}
                  {(!f.assignedSubjects || f.assignedSubjects.length === 0) && (
                    <span className={`text-[11px] ${t.subtleText}`}>None assigned</span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleToggle(f)}
              className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
            >
              <Power className="w-3.5 h-3.5" />
              {f.status === "active" ? "Deactivate Account" : "Activate Account"}
            </button>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.cardBg}`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-base font-bold ${t.heading}`}>Add Faculty Member</h3>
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
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Full Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Institutional Email *</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Department</label>
                <input value={department} onChange={(e) => setDepartment(e.target.value)} className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1 ${t.bodyText}`}>Assigned Subjects (comma-separated)</label>
                <input value={subjects} onChange={(e) => setSubjects(e.target.value)} className={`w-full px-3.5 py-2 text-xs rounded-xl border outline-none ${t.inputBg}`} />
              </div>
              <p className={`text-[10px] ${t.subtleText}`}>Default initial password: <code>Stride@2026</code></p>
              <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer">
                {busy ? "Creating..." : "Create Faculty Account"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
