"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  ShieldCheck,
  Briefcase,
  Compass,
  BarChart3,
  Plus,
  Play,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Power,
} from "lucide-react";

interface FacultyEligibilityModuleProps {
  facultyEmail: string;
  isDark: boolean;
  onNotify?: (msg: string) => void;
}

type SubTab = "university" | "placements" | "directory" | "analytics";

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
  created_by: string;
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

interface EvaluationRow {
  id: string;
  student_id: string;
  target_type: "university_exam" | "competitive_exam" | "placement";
  target_id: string;
  target_name: string;
  status: string;
  failed_criteria: string[];
  rule_version: number;
  evaluated_at: string;
}

interface InterestRow {
  id: string;
  student_id: string;
  exam_id: string;
  intended_year: number;
  preferred_course: string | null;
}

const EXAM_CATEGORIES = [
  "Engineering & Technical",
  "Medical & Healthcare",
  "Management",
  "Government & Competitive",
  "Postgraduate & Higher Education",
  "Other Opportunities",
] as const;

export default function FacultyEligibilityModule({
  facultyEmail,
  isDark,
  onNotify,
}: FacultyEligibilityModuleProps) {
  const [subTab, setSubTab] = useState<SubTab>("university");
  const [loading, setLoading] = useState(true);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [localToast, setLocalToast] = useState<string | null>(null);

  const [uniRules, setUniRules] = useState<UniversityRuleRow[]>([]);
  const [placements, setPlacements] = useState<PlacementRow[]>([]);
  const [directory, setDirectory] = useState<DirectoryExamRow[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [interests, setInterests] = useState<InterestRow[]>([]);

  // University Rule Form
  const [examName, setExamName] = useState("");
  const [dept, setDept] = useState("ALL");
  const [acadYear, setAcadYear] = useState("2026-27");
  const [minAtt, setMinAtt] = useState("75");
  const [minInternal, setMinInternal] = useState("40");
  const [minPractical, setMinPractical] = useState("40");
  const [minTheory, setMinTheory] = useState("40");
  const [minAgg, setMinAgg] = useState("40");
  const [minCgpa, setMinCgpa] = useState("0");
  const [compulsoryPass, setCompulsoryPass] = useState(true);

  // Placement Form
  const [compName, setCompName] = useState("");
  const [jobRole, setJobRole] = useState("");
  const [eligDepts, setEligDepts] = useState("IT, CS");
  const [minSsc, setMinSsc] = useState("60");
  const [minHsc, setMinHsc] = useState("60");
  const [minUg, setMinUg] = useState("65");
  const [pMinCgpa, setPMinCgpa] = useState("6.5");
  const [maxBacklogs, setMaxBacklogs] = useState("0");
  const [pMinAtt, setPMinAtt] = useState("75");
  const [skillsText, setSkillsText] = useState("React, SQL, TypeScript");
  const [deadline, setDeadline] = useState("");
  const [jobDesc, setJobDesc] = useState("");

  // Directory Form
  const [dirName, setDirName] = useState("");
  const [dirCategory, setDirCategory] = useState<string>(EXAM_CATEGORIES[0]);
  const [dirType, setDirType] = useState<
    "Official" | "Institutional" | "Unverified"
  >("Official");
  const [dirSource, setDirSource] = useState("");
  const [dirYear, setDirYear] = useState("2027");
  const [dirMinAgg, setDirMinAgg] = useState("50");
  const [dirDegrees, setDirDegrees] = useState("B.Sc. IT, B.Tech");
  const [dirDesc, setDirDesc] = useState("");

  const notify = useCallback(
    (msg: string) => {
      if (onNotify) onNotify(msg);
      setLocalToast(msg);
      setTimeout(() => setLocalToast(null), 4000);
    },
    [onNotify],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [uRes, pRes, dRes, eRes, iRes] = await Promise.all([
      supabase
        .from("university_exam_rules")
        .select("*")
        .order("updated_at", { ascending: false }),
      supabase
        .from("placement_opportunities")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("exam_directory").select("*").order("name"),
      supabase
        .from("eligibility_evaluations")
        .select("*")
        .order("evaluated_at", { ascending: false })
        .limit(200),
      supabase.from("student_exam_interests").select("*"),
    ]);

    if (uRes.data) setUniRules(uRes.data as UniversityRuleRow[]);
    if (pRes.data) setPlacements(pRes.data as PlacementRow[]);
    if (dRes.data) setDirectory(dRes.data as DirectoryExamRow[]);
    if (eRes.data) setEvaluations(eRes.data as EvaluationRow[]);
    if (iRes.data) setInterests(iRes.data as InterestRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runServerEvaluation = async (
    targetType: "university_exam" | "placement",
    targetId: string,
    label: string,
  ) => {
    setEvaluatingId(targetId);
    try {
      const res = await fetch("/api/eligibility/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Evaluation failed");
      notify(`Evaluated ${json.evaluated} students for ${label} & sent alerts`);
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Evaluation failed");
    } finally {
      setEvaluatingId(null);
    }
  };

  const createUniversityRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("university_exam_rules").insert({
      exam_name: examName.trim(),
      department: dept.trim() || "ALL",
      academic_year: acadYear.trim() || "2026-27",
      min_attendance: Number(minAtt) || 0,
      min_internal_marks: Number(minInternal) || 0,
      min_practical_marks: Number(minPractical) || 0,
      min_theory_marks: Number(minTheory) || 0,
      min_aggregate: Number(minAgg) || 0,
      min_cgpa: Number(minCgpa) || 0,
      require_all_compulsory_pass: compulsoryPass,
      is_active: true,
      version: 1,
      created_by: facultyEmail,
    });
    if (error) return notify(error.message);
    setExamName("");
    notify("University exam eligibility rule created");
    await loadAll();
  };

  const toggleUniversityRule = async (rule: UniversityRuleRow) => {
    const { error } = await supabase
      .from("university_exam_rules")
      .update({
        is_active: !rule.is_active,
        version: rule.version + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", rule.id);
    if (error) return notify(error.message);
    notify(
      `Rule "${rule.exam_name}" ${rule.is_active ? "disabled" : "enabled"}`,
    );
    await loadAll();
  };

  const createPlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    const parseList = (raw: string) =>
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

    const { error } = await supabase.from("placement_opportunities").insert({
      company_name: compName.trim(),
      job_role: jobRole.trim(),
      eligible_departments: parseList(eligDepts),
      eligible_courses: ["B.Sc. IT", "B.Tech", "BCA", "MCA"],
      min_ssc: Number(minSsc) || 0,
      min_hsc: Number(minHsc) || 0,
      min_ug_aggregate: Number(minUg) || 0,
      min_cgpa: Number(pMinCgpa) || 0,
      max_active_backlogs: Number(maxBacklogs) || 0,
      min_attendance: Number(pMinAtt) || 0,
      required_skills: parseList(skillsText),
      deadline: deadline || null,
      job_description: jobDesc.trim() || null,
      is_active: true,
      version: 1,
      created_by: facultyEmail,
    });
    if (error) return notify(error.message);
    setCompName("");
    setJobRole("");
    setJobDesc("");
    notify("Placement opportunity published");
    await loadAll();
  };

  const createDirectoryExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const degrees = dirDegrees
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { error } = await supabase.from("exam_directory").insert({
      name: dirName.trim(),
      category: dirCategory,
      description: dirDesc.trim() || null,
      eligibility_type: dirType,
      official_source: dirSource.trim() || "Official Authority",
      applicable_year: Number(dirYear) || 2027,
      is_verified: dirType !== "Unverified",
      criteria: {
        min_aggregate: Number(dirMinAgg) || 0,
        required_degrees: degrees,
      },
      created_by: facultyEmail,
    });
    if (error) return notify(error.message);
    setDirName("");
    setDirDesc("");
    notify("Examination added to directory");
    await loadAll();
  };

  const analytics = useMemo(() => {
    const uniEvals = evaluations.filter(
      (e) => e.target_type === "university_exam",
    );
    const placeEvals = evaluations.filter((e) => e.target_type === "placement");

    const countStatus = (rows: EvaluationRow[], status: string) =>
      rows.filter((r) => r.status === status).length;

    const interestCounts = new Map<string, number>();
    interests.forEach((i) => {
      const exam = directory.find((d) => d.id === i.exam_id);
      const key = exam?.name || "Other";
      interestCounts.set(key, (interestCounts.get(key) || 0) + 1);
    });

    const topExams = Array.from(interestCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      uniEligible: countStatus(uniEvals, "Eligible"),
      uniIneligible: countStatus(uniEvals, "Not Eligible"),
      uniPending: countStatus(uniEvals, "Pending Verification"),
      placeEligible: countStatus(placeEvals, "Eligible"),
      placeIneligible: countStatus(placeEvals, "Not Eligible"),
      placePending: countStatus(placeEvals, "Pending Verification"),
      totalInterests: interests.length,
      topExams,
    };
  }, [evaluations, interests, directory]);

  const exportEvaluationsCsv = () => {
    const header =
      "Student_ID,Type,Target_Name,Status,Rule_Version,Failed_Criteria,Evaluated_At";
    const rows = evaluations.map((e) =>
      [
        e.student_id,
        e.target_type,
        `"${e.target_name}"`,
        `"${e.status}"`,
        e.rule_version,
        `"${(e.failed_criteria || []).join("; ")}"`,
        e.evaluated_at,
      ].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stride-eligibility-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Eligibility report exported as CSV");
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
    divider: isDark ? "divide-neutral-800/70" : "divide-neutral-200",
    border: isDark ? "border-neutral-800" : "border-neutral-200",
  };

  return (
    <div className="space-y-5">
      {localToast && (
        <div className="px-4 py-2.5 rounded-xl bg-[#E5252A]/15 border border-[#E5252A]/40 text-xs text-[#ff6b5a]">
          {localToast}
        </div>
      )}

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            key: "university",
            label: "University Exam Rules",
            icon: ShieldCheck,
          },
          { key: "placements", label: "Campus Placements", icon: Briefcase },
          { key: "directory", label: "Exam Directory", icon: Compass },
          { key: "analytics", label: "Analytics & Reports", icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key as SubTab)}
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

      {/* TAB 1: UNIVERSITY EXAM ELIGIBILITY RULES */}
      {subTab === "university" && (
        <div className="space-y-4">
          <form
            onSubmit={createUniversityRule}
            className={`rounded-xl border p-4 space-y-3 text-xs ${t.card}`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">
                Configure University Examination Eligibility Rule
              </h2>
              <span className={`text-[11px] ${t.muted}`}>
                Faculty-defined thresholds (no hardcoded cutoffs)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                required
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="Exam Name (e.g. Sem VI End-Term)"
                className={`col-span-2 px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                placeholder="Department (ALL / IT / CS)"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={acadYear}
                onChange={(e) => setAcadYear(e.target.value)}
                placeholder="Academic Year (2026-27)"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={minAtt}
                onChange={(e) => setMinAtt(e.target.value)}
                placeholder="Min Attendance %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={minInternal}
                onChange={(e) => setMinInternal(e.target.value)}
                placeholder="Min Internal %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={minPractical}
                onChange={(e) => setMinPractical(e.target.value)}
                placeholder="Min Practical %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={minTheory}
                onChange={(e) => setMinTheory(e.target.value)}
                placeholder="Min Theory %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                min={0}
                max={100}
                value={minAgg}
                onChange={(e) => setMinAgg(e.target.value)}
                placeholder="Min Aggregate %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                placeholder="Min CGPA (0 = N/A)"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <label className="col-span-2 flex items-center gap-2 px-2">
                <input
                  type="checkbox"
                  checked={compulsoryPass}
                  onChange={(e) => setCompulsoryPass(e.target.checked)}
                />
                <span>All compulsory subjects must be passed (0 backlogs)</span>
              </label>
            </div>
            <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Save Eligibility Rule
            </button>
          </form>

          <div className={`rounded-xl border overflow-x-auto ${t.card}`}>
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${t.border} ${t.muted}`}>
                <tr>
                  <th className="p-3">Examination</th>
                  <th className="p-3">Thresholds (Att / Int / Agg)</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${t.divider}`}>
                {loading ? (
                  <tr>
                    <td colSpan={4} className={`p-6 text-center ${t.muted}`}>
                      Loading rules...
                    </td>
                  </tr>
                ) : uniRules.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={`p-6 text-center ${t.muted}`}>
                      No university exam rules configured yet.
                    </td>
                  </tr>
                ) : (
                  uniRules.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3">
                        <div className="font-semibold">{r.exam_name}</div>
                        <div className={`text-[10px] ${t.muted}`}>
                          Dept: {r.department} · {r.academic_year} · v
                          {r.version}
                        </div>
                      </td>
                      <td className="p-3">
                        Att ≥ {r.min_attendance}% · Int ≥ {r.min_internal_marks}
                        % · Agg ≥ {r.min_aggregate}%
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            r.is_active
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-neutral-500/20 text-neutral-400"
                          }`}
                        >
                          {r.is_active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="p-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={evaluatingId === r.id}
                          onClick={() =>
                            runServerEvaluation(
                              "university_exam",
                              r.id,
                              r.exam_name,
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Play className="w-3 h-3" />
                          {evaluatingId === r.id
                            ? "Running..."
                            : "Evaluate All"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleUniversityRule(r)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border cursor-pointer ${t.btnGhost}`}
                        >
                          <Power className="w-3 h-3" />
                          {r.is_active ? "Disable" : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CAMPUS PLACEMENT OPPORTUNITIES */}
      {subTab === "placements" && (
        <div className="space-y-4">
          <form
            onSubmit={createPlacement}
            className={`rounded-xl border p-4 space-y-3 text-xs ${t.card}`}
          >
            <h2 className="font-bold text-sm">
              Publish Company Placement Opportunity
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                required
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                placeholder="Company Name (e.g. ABC Technologies)"
                className={`col-span-2 px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                required
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                placeholder="Job Role (e.g. Software Engineer)"
                className={`col-span-2 px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={minSsc}
                onChange={(e) => setMinSsc(e.target.value)}
                placeholder="Min SSC %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={minHsc}
                onChange={(e) => setMinHsc(e.target.value)}
                placeholder="Min HSC %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={minUg}
                onChange={(e) => setMinUg(e.target.value)}
                placeholder="Min Graduation %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                step="0.1"
                value={pMinCgpa}
                onChange={(e) => setPMinCgpa(e.target.value)}
                placeholder="Min CGPA"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={maxBacklogs}
                onChange={(e) => setMaxBacklogs(e.target.value)}
                placeholder="Max Active Backlogs"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={pMinAtt}
                onChange={(e) => setPMinAtt(e.target.value)}
                placeholder="Min Attendance %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={eligDepts}
                onChange={(e) => setEligDepts(e.target.value)}
                placeholder="Departments (IT, CS)"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Skills (comma-separated)"
                className={`col-span-2 px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Short Job Description / Package"
                className={`col-span-2 px-3 py-2 rounded-lg border ${t.input}`}
              />
            </div>
            <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Publish Company Drive
            </button>
          </form>

          <div className={`rounded-xl border overflow-x-auto ${t.card}`}>
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${t.border} ${t.muted}`}>
                <tr>
                  <th className="p-3">Company &amp; Role</th>
                  <th className="p-3">Criteria (SSC / HSC / UG / Backlogs)</th>
                  <th className="p-3">Deadline</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${t.divider}`}>
                {placements.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={`p-6 text-center ${t.muted}`}>
                      No placement drives published yet.
                    </td>
                  </tr>
                ) : (
                  placements.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3">
                        <div className="font-semibold">{p.company_name}</div>
                        <div className={`text-[10px] ${t.muted}`}>
                          {p.job_role} · Depts:{" "}
                          {(p.eligible_departments || []).join(", ") || "All"}
                        </div>
                      </td>
                      <td className="p-3">
                        {p.min_ssc}% / {p.min_hsc}% / {p.min_ug_aggregate}% ·
                        Max {p.max_active_backlogs} backlogs
                      </td>
                      <td className="p-3">{p.deadline || "Open"}</td>
                      <td className="p-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={evaluatingId === p.id}
                          onClick={() =>
                            runServerEvaluation(
                              "placement",
                              p.id,
                              p.company_name,
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Play className="w-3 h-3" />
                          {evaluatingId === p.id
                            ? "Evaluating..."
                            : "Evaluate & Notify"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EXPANDABLE EXAM DIRECTORY */}
      {subTab === "directory" && (
        <div className="space-y-4">
          <form
            onSubmit={createDirectoryExam}
            className={`rounded-xl border p-4 space-y-3 text-xs ${t.card}`}
          >
            <h2 className="font-bold text-sm">
              Add Examination to Searchable Directory
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                required
                value={dirName}
                onChange={(e) => setDirName(e.target.value)}
                placeholder="Exam Name (e.g. NIMCET, GRE)"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <select
                value={dirCategory}
                onChange={(e) => setDirCategory(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              >
                {EXAM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={dirType}
                onChange={(e) =>
                  setDirType(
                    e.target.value as
                      | "Official"
                      | "Institutional"
                      | "Unverified",
                  )
                }
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              >
                <option value="Official">Official Eligibility</option>
                <option value="Institutional">Institutional Eligibility</option>
                <option value="Unverified">Unverified Eligibility</option>
              </select>
              <input
                value={dirSource}
                onChange={(e) => setDirSource(e.target.value)}
                placeholder="Official Source / Authority"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={dirYear}
                onChange={(e) => setDirYear(e.target.value)}
                placeholder="Applicable Year"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                type="number"
                value={dirMinAgg}
                onChange={(e) => setDirMinAgg(e.target.value)}
                placeholder="Min Aggregate %"
                className={`px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={dirDegrees}
                onChange={(e) => setDirDegrees(e.target.value)}
                placeholder="Eligible Degrees (comma-separated)"
                className={`col-span-2 px-3 py-2 rounded-lg border ${t.input}`}
              />
              <input
                value={dirDesc}
                onChange={(e) => setDirDesc(e.target.value)}
                placeholder="Brief exam overview"
                className={`col-span-2 sm:col-span-4 px-3 py-2 rounded-lg border ${t.input}`}
              />
            </div>
            <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add to Directory
            </button>
          </form>

          <div className={`rounded-xl border overflow-x-auto ${t.card}`}>
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${t.border} ${t.muted}`}>
                <tr>
                  <th className="p-3">Exam</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Source &amp; Verification</th>
                  <th className="p-3">Delete</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${t.divider}`}>
                {directory.map((ex) => (
                  <tr key={ex.id}>
                    <td className="p-3 font-semibold">{ex.name}</td>
                    <td className="p-3">{ex.category}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold mr-2 ${
                          ex.eligibility_type === "Unverified"
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {ex.eligibility_type}
                      </span>
                      <span className={t.muted}>
                        {ex.official_source || "—"} ({ex.applicable_year || "—"}
                        )
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase
                            .from("exam_directory")
                            .delete()
                            .eq("id", ex.id);
                          notify(`Removed ${ex.name}`);
                          await loadAll();
                        }}
                        className="text-[#E5252A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS & STUDENT REPORTS */}
      {subTab === "analytics" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <span className={`text-xs ${t.muted}`}>
                University Exam Eligible
              </span>
              <p className="text-2xl font-bold mt-2 text-emerald-400">
                {analytics.uniEligible}
              </p>
              <p className={`text-[11px] mt-1 ${t.muted}`}>
                Ineligible: {analytics.uniIneligible} · Pending:{" "}
                {analytics.uniPending}
              </p>
            </div>
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <span className={`text-xs ${t.muted}`}>Placement Eligible</span>
              <p className="text-2xl font-bold mt-2 text-sky-400">
                {analytics.placeEligible}
              </p>
              <p className={`text-[11px] mt-1 ${t.muted}`}>
                Ineligible: {analytics.placeIneligible} · Pending:{" "}
                {analytics.placePending}
              </p>
            </div>
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <span className={`text-xs ${t.muted}`}>
                Competitive Exam Interests
              </span>
              <p className="text-2xl font-bold mt-2 text-[#FF7A59]">
                {analytics.totalInterests}
              </p>
              <p className={`text-[11px] mt-1 ${t.muted}`}>
                Top: {analytics.topExams[0]?.[0] || "None yet"}
              </p>
            </div>
            <div
              className={`rounded-xl border p-4 flex flex-col justify-between ${t.card}`}
            >
              <span className={`text-xs ${t.muted}`}>Export Reports</span>
              <button
                type="button"
                onClick={exportEvaluationsCsv}
                className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#E5252A] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          <div className={`rounded-xl border overflow-x-auto ${t.card}`}>
            <div
              className={`px-4 py-3 border-b ${t.border} flex justify-between items-center`}
            >
              <h3 className="text-sm font-semibold">
                Recent Eligibility Evaluations ({evaluations.length})
              </h3>
            </div>
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${t.border} ${t.muted}`}>
                <tr>
                  <th className="p-3">Student ID</th>
                  <th className="p-3">Exam / Company</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Reason / Failed Criteria</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${t.divider}`}>
                {evaluations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className={`p-6 text-center ${t.muted}`}>
                      Run an evaluation from the University or Placements tab to
                      populate reports.
                    </td>
                  </tr>
                ) : (
                  evaluations.map((ev) => (
                    <tr key={ev.id}>
                      <td className="p-3 font-semibold">{ev.student_id}</td>
                      <td className="p-3">
                        <div>{ev.target_name}</div>
                        <div className={`text-[10px] ${t.muted}`}>
                          {ev.target_type} · v{ev.rule_version}
                        </div>
                      </td>
                      <td className="p-3">
                        {ev.status === "Eligible" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Eligible
                          </span>
                        ) : ev.status === "Not Eligible" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5252A]/15 text-[#E5252A] font-semibold">
                            <XCircle className="w-3 h-3" /> Not Eligible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 font-semibold">
                            <Clock className="w-3 h-3" /> {ev.status}
                          </span>
                        )}
                      </td>
                      <td className={`p-3 ${t.muted}`}>
                        {ev.failed_criteria?.length > 0
                          ? ev.failed_criteria.join(" | ")
                          : "All criteria met"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
