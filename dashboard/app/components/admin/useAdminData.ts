"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ActivityLog,
  ClassifiedStudent,
  DatasetEntry,
  PublicUserAccount,
  RuleConfig,
} from "@/types";
import { CohortAnalytics } from "../faculty/useFacultyData";

export interface AdminPayload {
  summary: {
    totalRegisteredStudents: number;
    totalFaculty: number;
    totalAdmins: number;
    totalAcademicRecords: number;
    totalRequiringSupport: number;
    highSupport: number;
    moderateSupport: number;
    lowSupport: number;
    avgAttendance: number;
    avgMarks: number;
    avgAssignments: number;
  };
  analytics: CohortAnalytics;
  users: PublicUserAccount[];
  students: ClassifiedStudent[];
  datasets: DatasetEntry[];
  activityLogs: ActivityLog[];
  rules: RuleConfig;
}

export function useAdminData() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to load admin overview.");
    }
    return json as AdminPayload;
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchOverview();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [fetchOverview]);

  useEffect(() => {
    let cancelled = false;
    fetchOverview()
      .then((json) => {
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load data.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchOverview]);

  return { data, loading, error, reload };
}
