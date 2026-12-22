"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  evaluateUniversityExam,
  evaluateCompetitiveExam,
  evaluatePlacement,
  StudentAcademicSnapshot,
  EligibilityStatus,
} from "@/lib/eligibilityEngine";
import {
  ShieldCheck,
  Compass,
  Briefcase,
  Bell,
  Search,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  CheckCheck,
  ExternalLink,
} from "lucide-react";

interface StudentEligibilityModuleProps {
  studentId: string;
  attendance: number;
  test1: number;
  test3: number;
  assignments: number;
  batchName: string;
  isDark: boolean;
}

type StudentSubTab = "university" | "explorer" | "placements" | "notifications";

interface AcademicProfileRow {
  student_id: string;
  ssc_pct: number;
  hsc_pct: number;
  diploma_pct: number | null;
  ug_aggregate: number;
  cgpa: number;
  active_backlogs: number;
  course: string;
  department: string;
  skills: string[];
  certifications: string[];
  verified: boolean;
}

interface UniversityRuleRow {
  id: string;
  exam_name: string;
  department: string;
  academic_year: string;
  min_attendance: number;
  min_internal_marks: number;
  min_practical_marks: number;
  min_theory_marks: number;
  min_aggregate: number;
  min_cgpa: number;
  require_all_compulsory_pass: boolean;
  is_active: boolean;
  version: number;
}

interface DirectoryExamRow {
  id: string;
  name: string;
  category: string;
  description: string | null;
  eligibility_type: "Institutional" | "Official" | "Unverified";
  official_source: string | null;
  applicable_year: number | null;
  criteria: {
    min_aggregate?: number;
    min_cgpa?: number;
    required_degrees?: string[];
  };
  is_verified: boolean;
}

interface InterestRow {
  id: string;
  student_id: string;
  exam_id: string;
  intended_year: number;
  preferred_course: string | null;
  career_goal: string | null;
}

interface PlacementRow {
  id: string;
  company_name: string;
  job_role: string;
  eligible_courses: string[];
  eligible_departments: string[];
  min_ssc: number;
  min_hsc: number;
  min_diploma: number;
  min_ug_aggregate: number;
  min_cgpa: number;
  max_active_backlogs: number;
  min_attendance: number;
  required_skills: string[];
  deadline: string | null;
  job_description: string | null;
  is_active: boolean;
}

interface NotificationRow {
  id: string;
  student_id: string;
  category: string;
  title: string;
  message: string;
  status_badge: string | null;
  is_read: boolean;
  created_at: string;
}

function StatusBadge({ status }: { status: EligibilityStatus | string }) {
  if (status === "Eligible") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold">
        <CheckCircle2 className="w-3 h-3" /> Eligible
      </span>
    );
  }
  if (status === "Not Eligible") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5252A]/15 text-[#E5252A] text-[11px] font-semibold">
        <XCircle className="w-3 h-3" /> Not Eligible
      </span>
    );
  }
  if (status === "Progress Required") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 text-[11px] font-semibold">
        <TrendingUp className="w-3 h-3" /> Progress Required
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-semibold">
      <Clock className="w-3 h-3" /> Pending Verification
    </span>
  );
}

export default function StudentEligibilityModule({
  studentId,
  attendance,
  test1,
  test3,
  assignments,
  batchName,
  isDark,
}: StudentEligibilityModuleProps) {
  const [subTab, setSubTab] = useState<StudentSubTab>("university");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [acadProfile, setAcadProfile] = useState<AcademicProfileRow | null>(
    null,
  );
  const [uniRules, setUniRules] = useState<UniversityRuleRow[]>([]);
  const [directory, setDirectory] = useState<DirectoryExamRow[]>([]);
  const [interests, setInterests] = useState<InterestRow[]>([]);
  const [placements, setPlacements] = useState<PlacementRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);

  // Explorer search & add interest state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [intendedYear, setIntendedYear] = useState("2027");
  const [preferredCourse, setPreferredCourse] = useState("MCA / M.Tech");
  const [careerGoal, setCareerGoal] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    const [profRes, uniRes, dirRes, intRes, placeRes, notifRes] =
      await Promise.all([
        supabase
          .from("student_academic_profiles")
          .select("*")
          .eq("student_id", studentId)
          .maybeSingle(),
        supabase
          .from("university_exam_rules")
          .select("*")
          .eq("is_active", true)
          .order("updated_at", { ascending: false }),
        supabase.from("exam_directory").select("*").order("name"),
        supabase
          .from("student_exam_interests")
          .select("*")
          .eq("student_id", studentId)
          .order("created_at", { ascending: false }),
        supabase
          .from("placement_opportunities")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("notifications")
          .select("*")
          .eq("student_id", studentId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

    if (profRes.data) setAcadProfile(profRes.data as AcademicProfileRow);
    if (uniRes.data) setUniRules(uniRes.data as UniversityRuleRow[]);
    if (dirRes.data) setDirectory(dirRes.data as DirectoryExamRow[]);
    if (intRes.data) setInterests(intRes.data as InterestRow[]);
    if (placeRes.data) setPlacements(placeRes.data as PlacementRow[]);
    if (notifRes.data) setNotifications(notifRes.data as NotificationRow[]);
    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const snapshot = useMemo<StudentAcademicSnapshot>(
    () => ({
      student_id: studentId,
      attendance,
      internal_marks: test1,
      practical_marks: assignments,
      theory_marks: test3,
      ssc_pct: Number(acadProfile?.ssc_pct ?? 75),
      hsc_pct: Number(acadProfile?.hsc_pct ?? 72),
      diploma_pct: acadProfile?.diploma_pct ?? null,
      ug_aggregate: Number(acadProfile?.ug_aggregate ?? test3 ?? 0),
      cgpa: Number(
        acadProfile?.cgpa ?? Number(((test3 || 70) / 9.5).toFixed(2)),
      ),
      active_backlogs: Number(acadProfile?.active_backlogs ?? 0),
      course: acadProfile?.course || "B.Sc. IT",
      department: acadProfile?.department || batchName || "IT",
      skills: acadProfile?.skills || [],
      certifications: acadProfile?.certifications || [],
      verified: acadProfile ? acadProfile.verified : true,
    }),
    [studentId, attendance, test1, test3, assignments, batchName, acadProfile],
  );

  const uniEvaluations = useMemo(() => {
    return uniRules
      .filter(
        (r) =>
          r.department.toUpperCase() === "ALL" ||
          r.department.toUpperCase() === snapshot.department.toUpperCase(),
      )
      .map((rule) => ({
        rule,
        result: evaluateUniversityExam(snapshot, rule),
      }));
  }, [uniRules, snapshot]);

  const myExamDashboard = useMemo(() => {
    return interests
      .map((interest) => {
        const exam = directory.find((d) => d.id === interest.exam_id);
        if (!exam) return null;
        return {
          interest,
          exam,
          result: evaluateCompetitiveExam(snapshot, exam),
        };
      })
      .filter(Boolean) as {
      interest: InterestRow;
      exam: DirectoryExamRow;
      result: ReturnType<typeof evaluateCompetitiveExam>;
    }[];
  }, [interests, directory, snapshot]);

  const placementEvaluations = useMemo(() => {
    return placements.map((company) => ({
      company,
      result: evaluatePlacement(snapshot, company),
    }));
  }, [placements, snapshot]);

  const categories = useMemo(
    () => Array.from(new Set(directory.map((d) => d.category))).sort(),
    [directory],
  );

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directory.filter((ex) => {
      const catOk = categoryFilter === "ALL" || ex.category === categoryFilter;
      const qOk =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        (ex.description || "").toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [directory, searchQuery, categoryFilter]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications],
  );

  const registerInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) return;
    const exam = directory.find((d) => d.id === selectedExamId);

    const { error } = await supabase.from("student_exam_interests").upsert(
      {
        student_id: studentId,
        exam_id: selectedExamId,
        intended_year: Number(intendedYear) || 2027,
        preferred_course: preferredCourse.trim() || null,
        career_goal: careerGoal.trim() || null,
      },
      { onConflict: "student_id,exam_id" },
    );
    if (error) return notify(error.message);

    if (exam) {
      await supabase.from("notifications").insert({
        student_id: studentId,
        category: "exam",
        title: `Added Exam Interest — ${exam.name}`,
        message: `You added ${exam.name} (${intendedYear}) to your career plan. Check your eligibility dashboard for requirements.`,
        status_badge: exam.is_verified ? "Verified" : "Unverified",
      });
    }

    setSelectedExamId(null);
    setCareerGoal("");
    notify(`Added ${exam?.name || "exam"} to your interests`);
    await loadData();
  };

  const removeInterest = async (id: string) => {
    await supabase.from("student_exam_interests").delete().eq("id", id);
    notify("Removed examination interest");
    await loadData();
  };

  const markAllRead = async () => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("student_id", studentId)
      .eq("is_read", false);
    await loadData();
  };

  const t = {
    card: isDark
      ? "bg-[#121215] border-neutral-800/90"
      : "bg-white border-neutral-200/90",
    subCard: isDark
      ? "bg-[#0B0B0D] border-neutral-800"
      : "bg-[#F9FAFB] border-neutral-200",
    input: isDark
      ? "bg-[#0B0B0D] border-neutral-800 text-white"
      : "bg-white border-neutral-200 text-neutral-900",
    btnGhost: isDark
      ? "bg-[#16161A] hover:bg-[#1F1F25] border-neutral-800 text-neutral-200"
      : "bg-white hover:bg-neutral-50 border-neutral-200 text-neutral-700",
    muted: isDark ? "text-neutral-400" : "text-neutral-500",
    border: isDark ? "border-neutral-800" : "border-neutral-200",
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-400">
          {toast}
        </div>
      )}

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "university", label: "University Exams", icon: ShieldCheck },
          { key: "explorer", label: "Competitive & Higher Ed", icon: Compass },
          { key: "placements", label: "Campus Placements", icon: Briefcase },
          {
            key: "notifications",
            label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ""}`,
            icon: Bell,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key as StudentSubTab)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                active ? "bg-[#E5252A] border-[#E5252A] text-white" : t.btnGhost
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: UNIVERSITY EXAM ELIGIBILITY */}
      {subTab === "university" && (
        <div className="space-y-4">
          <div
            className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-2 text-xs ${t.card}`}
          >
            <div>
              <h2 className="text-sm font-semibold">
                University Examination Eligibility
              </h2>
              <p className={t.muted}>
                Evaluated against active faculty-configured rules · Attendance:{" "}
                <b>{snapshot.attendance}%</b> · Aggregate:{" "}
                <b>{snapshot.ug_aggregate}%</b> · Backlogs:{" "}
                <b>{snapshot.active_backlogs}</b>
              </p>
            </div>
          </div>

          {loading ? (
            <div
              className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
            >
              Checking eligibility...
            </div>
          ) : uniEvaluations.length === 0 ? (
            <div
              className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
            >
              No active university examination rules published for your
              department yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {uniEvaluations.map(({ rule, result }) => (
                <div
                  key={rule.id}
                  className={`rounded-xl border p-5 space-y-3 ${t.card}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{rule.exam_name}</h3>
                      <p className={`text-[11px] ${t.muted}`}>
                        {rule.academic_year} · Dept: {rule.department} · Rule v
                        {rule.version}
                      </p>
                    </div>
                    <StatusBadge status={result.status} />
                  </div>

                  <div
                    className={`p-3 rounded-lg border text-[11px] space-y-1 ${t.subCard}`}
                  >
                    <p className="font-semibold">Required Thresholds</p>
                    <p className={t.muted}>
                      Attendance ≥ {rule.min_attendance}% · Internal ≥{" "}
                      {rule.min_internal_marks}% · Aggregate ≥{" "}
                      {rule.min_aggregate}%
                    </p>
                  </div>

                  {result.failed_criteria.length > 0 ? (
                    <div className="space-y-1 text-xs text-[#E5252A]">
                      {result.failed_criteria.map((reason, idx) => (
                        <p key={idx}>• {reason}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-400">
                      ✓ You satisfy all institutional requirements for this
                      examination.
                    </p>
                  )}

                  <p className={`text-[11px] ${t.muted}`}>
                    Next step: {result.recommended_actions[0]}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPETITIVE & HIGHER-ED EXPLORER + MY INTERESTS */}
      {subTab === "explorer" && (
        <div className="space-y-5">
          {/* Student's Selected Examinations Dashboard */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              My Selected Examinations ({myExamDashboard.length})
            </h2>
            {myExamDashboard.length === 0 ? (
              <div
                className={`rounded-xl border p-5 text-xs ${t.card} ${t.muted}`}
              >
                You haven&apos;t added any competitive or postgraduate exams
                yet. Explore the directory below to add your targets.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myExamDashboard.map(({ interest, exam, result }) => (
                  <div
                    key={interest.id}
                    className={`rounded-xl border p-4 space-y-3 ${t.card}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`text-[10px] font-semibold ${t.muted}`}
                        >
                          {exam.category} · Target {interest.intended_year}
                        </span>
                        <h3 className="text-sm font-bold">{exam.name}</h3>
                      </div>
                      <StatusBadge status={result.status} />
                    </div>

                    <div
                      className={`p-2.5 rounded-lg border text-[11px] ${t.subCard}`}
                    >
                      <span className="font-semibold">
                        {exam.eligibility_type} Eligibility
                      </span>
                      <span className={t.muted}>
                        {" "}
                        · Source: {exam.official_source || "Unverified"} (
                        {exam.applicable_year || "N/A"})
                      </span>
                    </div>

                    {result.failed_criteria.length > 0 && (
                      <div className="text-xs text-sky-400 space-y-0.5">
                        {result.failed_criteria.map((f, i) => (
                          <p key={i}>• {f}</p>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span className={`text-[11px] truncate ${t.muted}`}>
                        {interest.preferred_course || "General Track"}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeInterest(interest.id)}
                        className="text-xs text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Interest Registration Form (when an exam is selected) */}
          {selectedExamId && (
            <form
              onSubmit={registerInterest}
              className={`rounded-xl border p-4 space-y-3 text-xs border-[#E5252A]/50 ${t.card}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">
                  Add {directory.find((d) => d.id === selectedExamId)?.name} to
                  My Interests
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedExamId(null)}
                  className={`text-xs cursor-pointer ${t.muted}`}
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="number"
                  required
                  value={intendedYear}
                  onChange={(e) => setIntendedYear(e.target.value)}
                  placeholder="Intended Year (e.g. 2027)"
                  className={`px-3 py-2 rounded-lg border ${t.input}`}
                />
                <input
                  value={preferredCourse}
                  onChange={(e) => setPreferredCourse(e.target.value)}
                  placeholder="Preferred Course / Degree"
                  className={`px-3 py-2 rounded-lg border ${t.input}`}
                />
                <input
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="Career / Higher-Ed Goal"
                  className={`px-3 py-2 rounded-lg border ${t.input}`}
                />
              </div>
              <button className="px-4 py-2 rounded-lg bg-[#E5252A] text-white font-semibold cursor-pointer">
                Save Exam Interest
              </button>
            </form>
          )}

          {/* Searchable Exam Directory */}
          <section className={`rounded-xl border overflow-hidden ${t.card}`}>
            <div
              className={`p-4 border-b ${t.border} flex flex-wrap items-center justify-between gap-2.5`}
            >
              <h2 className="text-sm font-semibold">
                Explore Competitive &amp; Higher Education Directory
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search GATE, CAT, SSC..."
                    className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${t.input}`}
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={`px-3 py-1.5 rounded-lg border text-xs ${t.input}`}
                >
                  <option value="ALL">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
              {filteredDirectory.map((ex) => {
                const alreadyAdded = interests.some((i) => i.exam_id === ex.id);
                return (
                  <div
                    key={ex.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between space-y-3 ${t.subCard}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold text-[#FF7A59]">
                          {ex.category}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            ex.eligibility_type === "Unverified"
                              ? "bg-amber-500/15 text-amber-400"
                              : "bg-emerald-500/15 text-emerald-400"
                          }`}
                        >
                          {ex.eligibility_type}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold mt-1">{ex.name}</h3>
                      <p className={`text-xs mt-1 ${t.muted}`}>
                        {ex.description || "Official entrance examination."}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className={`text-[10px] ${t.muted}`}>
                        {ex.official_source || "Authority"} ·{" "}
                        {ex.applicable_year || "2027"}
                      </span>
                      <button
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => setSelectedExamId(ex.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          alreadyAdded
                            ? "bg-emerald-500/15 text-emerald-400 cursor-default"
                            : "bg-[#E5252A] hover:bg-[#CC1E23] text-white"
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Added
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" /> Add Interest
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: CAMPUS PLACEMENT ELIGIBILITY */}
      {subTab === "placements" && (
        <div className="space-y-4">
          <div className={`rounded-xl border p-4 text-xs ${t.card}`}>
            <h2 className="text-sm font-semibold">
              Campus Placement Opportunities
            </h2>
            <p className={`mt-1 ${t.muted}`}>
              Your Profile: SSC <b>{snapshot.ssc_pct}%</b> · HSC{" "}
              <b>{snapshot.hsc_pct}%</b> · Graduation{" "}
              <b>{snapshot.ug_aggregate}%</b> · CGPA <b>{snapshot.cgpa}</b> ·
              Active Backlogs: <b>{snapshot.active_backlogs}</b>
            </p>
          </div>

          {placementEvaluations.length === 0 ? (
            <div
              className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
            >
              No campus placement drives published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {placementEvaluations.map(({ company, result }) => (
                <div
                  key={company.id}
                  className={`rounded-xl border p-5 flex flex-col justify-between space-y-3 ${t.card}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold">
                          {company.company_name}
                        </h3>
                        <p className={`text-xs ${t.muted}`}>
                          {company.job_role}
                        </p>
                      </div>
                      <StatusBadge status={result.status} />
                    </div>

                    <div
                      className={`p-3 rounded-lg border text-[11px] space-y-1 ${t.subCard}`}
                    >
                      <p>
                        Criteria: SSC ≥ {company.min_ssc}% · HSC ≥{" "}
                        {company.min_hsc}% · UG ≥ {company.min_ug_aggregate}% ·
                        Max {company.max_active_backlogs} Backlogs
                      </p>
                      {company.required_skills?.length > 0 && (
                        <p className={t.muted}>
                          Skills: {company.required_skills.join(", ")}
                        </p>
                      )}
                    </div>

                    {result.failed_criteria.length > 0 ? (
                      <div className="text-xs text-[#E5252A] space-y-1">
                        {result.failed_criteria.map((reason, idx) => (
                          <p key={idx}>• {reason}</p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-400">
                        ✓ Congratulations! You meet all eligibility criteria for{" "}
                        {company.company_name}.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-inherit text-[11px]">
                    <span className={t.muted}>
                      Deadline: {company.deadline || "Open"}
                    </span>
                    {result.status === "Eligible" && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        Ready to Apply <ExternalLink className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: IN-APP NOTIFICATION CENTRE */}
      {subTab === "notifications" && (
        <div className="space-y-3">
          <div
            className={`rounded-xl border p-4 flex items-center justify-between ${t.card}`}
          >
            <div>
              <h2 className="text-sm font-semibold">
                Eligibility &amp; Placement Notifications
              </h2>
              <p className={`text-[11px] ${t.muted}`}>
                Automated updates when rules, marks, or placement drives change
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div
              className={`rounded-xl border p-6 text-xs ${t.card} ${t.muted}`}
            >
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 space-y-1.5 text-xs ${
                  !n.is_read ? "border-[#E5252A]/50" : ""
                } ${t.card}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{n.title}</span>
                  <div className="flex items-center gap-2">
                    {n.status_badge && <StatusBadge status={n.status_badge} />}
                    <span className={`text-[10px] ${t.muted}`}>
                      {new Date(n.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <p className={t.muted}>{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
