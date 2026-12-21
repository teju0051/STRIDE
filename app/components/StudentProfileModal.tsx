"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  Sun,
  Moon,
  Sparkles,
  MessageSquarePlus,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User,
} from "lucide-react";

export interface StudentProfileData {
  id: string;
  name: string;
  email?: string | null;
  batch: string;
  subject: string;
  attendance: number;
  test1: number;
  test2: number;
  test3: number;
  assignments: number;
  priority: "High" | "Moderate" | "Low";
  reason: string;
  mentoringAction: string;
  status?: string;
}

export interface ProfileMentoringNote {
  id: string;
  author: string;
  note: string;
  created_at: string;
}

interface StudentProfileModalProps {
  student: StudentProfileData | null;
  notes: ProfileMentoringNote[];
  onClose: () => void;
  onAddNote: (noteText: string) => Promise<void>;
  onDelete?: () => Promise<void>;
  initialDark?: boolean;
}

type ProfileTab = "overview" | "notes" | "settings";

export default function StudentProfileModal({
  student,
  notes,
  onClose,
  onAddNote,
  onDelete,
  initialDark = true,
}: StudentProfileModalProps) {
  const [dark, setDark] = useState(initialDark);
  const [tab, setTab] = useState<ProfileTab>("overview");
  const [noteInput, setNoteInput] = useState("");
  const [saving, setSaving] = useState(false);

  const initials = useMemo(() => {
    if (!student?.name) return "ST";
    return student.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
  }, [student?.name]);

  if (!student) return null;

  const badgeClass =
    student.priority === "High"
      ? dark
        ? "bg-[#E5252A]/20 text-[#ff7b6b] border-[#E5252A]/40"
        : "bg-rose-50 text-[#E5252A] border-rose-200"
      : student.priority === "Moderate"
        ? dark
          ? "bg-[#FF7A59]/20 text-[#ffb09c] border-[#FF7A59]/40"
          : "bg-orange-50 text-[#d45738] border-orange-200"
        : dark
          ? "bg-[#10B981]/20 text-[#4ade80] border-[#10B981]/40"
          : "bg-emerald-50 text-[#059669] border-emerald-200";

  const surface = dark
    ? "bg-[#0D0D10] text-white border-neutral-800"
    : "bg-white text-neutral-900 border-neutral-200";

  const subSurface = dark
    ? "bg-[#141419] border-neutral-800/90"
    : "bg-[#F8F9FB] border-neutral-200/90";

  const muted = dark ? "text-neutral-400" : "text-neutral-500";

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setSaving(true);
    try {
      await onAddNote(noteInput.trim());
      setNoteInput("");
      setTab("notes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div
        className={`w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border shadow-2xl grid grid-cols-1 md:grid-cols-12 ${surface}`}
      >
        {/* LEFT WATERMELON PROFILE HERO (DESKTOP & MOBILE TOP) */}
        <div className="md:col-span-5 relative overflow-hidden p-6 sm:p-7 flex flex-col justify-between bg-gradient-to-b from-[#E5252A] via-[#d6242b] to-[#FF7A59] text-white">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-white/15 backdrop-blur px-2.5 py-1 rounded-full">
              <GraduationCap className="w-3.5 h-3.5" /> Student Profile
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                aria-label="Toggle profile theme"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer transition"
              >
                {dark ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close profile"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="my-7 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-white text-[#E5252A] ring-4 ring-white/40 flex items-center justify-center text-2xl font-black shadow-lg">
              {initials}
            </div>
            <h2 className="mt-4 text-xl font-bold tracking-tight">
              {student.name}
            </h2>
            <p className="text-xs text-white/85 mt-0.5">
              {student.batch} · {student.subject} · ID {student.id}
            </p>
            {student.email && (
              <p className="text-[11px] text-white/75 mt-1">{student.email}</p>
            )}

            {/* 3 STAT COUNTERS */}
            <div className="mt-6 w-full grid grid-cols-3 gap-2 rounded-2xl bg-black/15 backdrop-blur-xs p-3">
              <div>
                <p className="text-base font-extrabold">
                  {student.attendance}%
                </p>
                <p className="text-[10px] text-white/80">Attendance</p>
              </div>
              <div className="border-x border-white/20">
                <p className="text-base font-extrabold">{student.test3}%</p>
                <p className="text-[10px] text-white/80">Latest T3</p>
              </div>
              <div>
                <p className="text-base font-extrabold">
                  {student.assignments}%
                </p>
                <p className="text-[10px] text-white/80">Homework</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-white/85 pt-2 border-t border-white/20">
            <span>Status: {student.status || "Active"}</span>
            <span className="font-semibold">{notes.length} Notes</span>
          </div>
        </div>

        {/* RIGHT INTERACTIVE PANEL */}
        <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-5">
          <div className="space-y-5">
            {/* TOP TABS */}
            <div className="flex items-center justify-between gap-2 border-b border-inherit pb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                {(
                  [
                    { id: "overview", label: "Overview", icon: User },
                    {
                      id: "notes",
                      label: `Notes (${notes.length})`,
                      icon: FileText,
                    },
                    { id: "settings", label: "Actions", icon: Sparkles },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition cursor-pointer ${
                        active
                          ? "bg-[#E5252A] text-white"
                          : `${muted} hover:bg-neutral-500/10`
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <span
                className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeClass}`}
              >
                {student.priority} Priority
              </span>
            </div>

            {tab === "overview" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className={`rounded-2xl border p-3.5 ${subSurface}`}>
                    <p className={muted}>Test 1</p>
                    <p className="text-lg font-bold mt-1">{student.test1}%</p>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${subSurface}`}>
                    <p className={muted}>Test 2</p>
                    <p className="text-lg font-bold mt-1">{student.test2}%</p>
                  </div>
                  <div className={`rounded-2xl border p-3.5 ${subSurface}`}>
                    <p className={muted}>Test 3</p>
                    <p className="text-lg font-bold mt-1 text-[#E5252A]">
                      {student.test3}%
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded-2xl border p-4 space-y-1.5 ${subSurface}`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {student.priority === "Low" ? (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#FF7A59]" />
                    )}
                    <span>Reason: {student.reason}</span>
                  </div>
                  <p className={`text-xs leading-relaxed ${muted}`}>
                    {student.mentoringAction}
                  </p>
                </div>

                <form onSubmit={handleSaveNote} className="flex gap-2 text-xs">
                  <input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add mentoring note..."
                    className={`flex-1 px-3.5 py-2.5 rounded-xl border ${subSurface}`}
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <MessageSquarePlus className="w-4 h-4" />
                    {saving ? "Saving..." : "Save"}
                  </button>
                </form>
              </div>
            )}

            {tab === "notes" && (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {notes.length === 0 ? (
                  <div
                    className={`rounded-2xl border p-6 text-center text-xs ${subSurface} ${muted}`}
                  >
                    No mentoring notes recorded yet.
                  </div>
                ) : (
                  notes.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-2xl border p-3.5 text-xs space-y-1 ${subSurface}`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#E5252A]">
                          {n.author}
                        </span>
                        <span className={muted}>
                          {new Date(n.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="leading-relaxed">{n.note}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "settings" && (
              <div className="space-y-3 text-xs">
                <div
                  className={`rounded-2xl border p-4 space-y-1 ${subSurface}`}
                >
                  <p className="font-bold">Decision-Support Notice</p>
                  <p className={muted}>
                    This profile assists faculty mentoring and does not apply
                    automated grades or disciplinary actions.
                  </p>
                </div>
                {onDelete && (
                  <button
                    type="button"
                    onClick={onDelete}
                    className="w-full py-2.5 rounded-xl border border-[#E5252A]/50 text-[#E5252A] font-semibold hover:bg-[#E5252A]/10 cursor-pointer"
                  >
                    Delete Student Record
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-inherit flex items-center justify-between text-[11px]">
            <span className={muted}>Click tabs to switch views</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-full border border-neutral-700/50 font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
