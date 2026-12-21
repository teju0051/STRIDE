"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Eye, ChevronLeft, ChevronRight, BarChart2, ShieldCheck } from "lucide-react";
import { useFacultyData } from "../../components/faculty/useFacultyData";
import {
  ChartCard,
  ErrorBanner,
  LoadingState,
  PageHeader,
  PriorityBadge,
  ProgressBar,
  StudentDetailModal,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";
import { ClassifiedStudent, SupportPriority } from "@/types";

const PAGE_SIZE = 8;

export default function FacultyStudentsPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useFacultyData();
  const { t } = useDashboardTheme();

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | SupportPriority>("ALL");
  const [cohortFilter, setCohortFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ClassifiedStudent | null>(null);

  const cohorts = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.students.map((s) => s.cohort))).sort();
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.students.filter((s) => {
      const matchesSearch =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.cohort.toLowerCase().includes(q) ||
        s.reasons.some((r) => r.toLowerCase().includes(q));
      const matchesPriority =
        priorityFilter === "ALL" || s.priority === priorityFilter;
      const matchesCohort = cohortFilter === "ALL" || s.cohort === cohortFilter;
      return matchesSearch && matchesPriority && matchesCohort;
    });
  }, [data, search, priorityFilter, cohortFilter]);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorBanner message={error || "Failed to load students."} onRetry={reload} />;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Records"
        description="Searchable, filterable, paginated directory with explainable priority classifications."
      />

      <ChartCard
        title={`Showing ${filtered.length} of ${data.students.length} students`}
        subtitle="Click any action to inspect details, performance breakdown, or support status reason"
      >
        {/* Filter bar */}
        <div className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${t.subtleText}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Student ID, cohort, or reason..."
              className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl border outline-none transition ${t.inputBg}`}
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value as "ALL" | SupportPriority);
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs rounded-xl border outline-none cursor-pointer ${t.inputBg}`}
          >
            <option value="ALL">All Priorities</option>
            <option value="High">High Support Priority</option>
            <option value="Moderate">Moderate Support Priority</option>
            <option value="Low">Low Support Priority</option>
          </select>
          <select
            value={cohortFilter}
            onChange={(e) => {
              setCohortFilter(e.target.value);
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs rounded-xl border outline-none cursor-pointer ${t.inputBg}`}
          >
            <option value="ALL">All Cohorts</option>
            {cohorts.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className={`border-b ${t.tableHeader}`}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Student ID</th>
                <th className="text-left px-4 py-3 font-semibold">Attendance</th>
                <th className="text-left px-4 py-3 font-semibold">Exam Marks</th>
                <th className="text-left px-4 py-3 font-semibold">Assignments</th>
                <th className="text-left px-4 py-3 font-semibold">Support Priority</th>
                <th className="text-left px-4 py-3 font-semibold">Reason</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {pageItems.map((s) => (
                <tr key={s.id} className={t.tableHover}>
                  <td className="px-4 py-3.5">
                    <p className={`font-mono font-bold ${t.heading}`}>{s.id}</p>
                    <p className={`text-[10px] ${t.subtleText}`}>{s.cohort}</p>
                  </td>
                  <td className="px-4 py-3.5 min-w-[110px]">
                    <div className="flex items-center gap-2">
                      <span className="w-8 font-medium">{s.attendance}%</span>
                      <ProgressBar value={s.attendance} height="h-1.5" />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 min-w-[110px]">
                    <div className="flex items-center gap-2">
                      <span className="w-8 font-semibold">{s.examMarks}%</span>
                      <ProgressBar value={s.examMarks} height="h-1.5" />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 min-w-[110px]">
                    <div className="flex items-center gap-2">
                      <span className="w-8 font-medium">{s.assignmentCompletion}%</span>
                      <ProgressBar value={s.assignmentCompletion} height="h-1.5" />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <PriorityBadge priority={s.priority} />
                  </td>
                  <td className={`px-4 py-3.5 max-w-[240px] truncate ${t.mutedText}`} title={s.reasons.join(" • ")}>
                    {s.reasons[0]}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelected(s)}
                        title="View Details"
                        className={`p-1.5 rounded-lg border cursor-pointer ${t.btnGhost}`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected(s)}
                        title="View Performance"
                        className={`p-1.5 rounded-lg border cursor-pointer ${t.btnGhost}`}
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected(s)}
                        title="View Support Status"
                        className={`p-1.5 rounded-lg border cursor-pointer ${t.btnGhost}`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={7} className={`px-4 py-10 text-center ${t.mutedText}`}>
                    No student records match your current search and filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={`mt-4 pt-4 border-t flex items-center justify-between text-xs ${t.border} ${t.mutedText}`}>
          <span>
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border cursor-pointer disabled:opacity-40 ${t.btnGhost}`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border cursor-pointer disabled:opacity-40 ${t.btnGhost}`}
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </ChartCard>

      {selected && (
        <StudentDetailModal
          student={selected}
          onClose={() => setSelected(null)}
          onLogMentoring={(id) => router.push(`/faculty/mentoring?studentId=${encodeURIComponent(id)}`)}
        />
      )}
    </div>
  );
}
