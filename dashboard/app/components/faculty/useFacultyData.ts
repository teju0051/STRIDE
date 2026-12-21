"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ClassifiedStudent,
  DatasetEntry,
  MentoringRecord,
  RuleConfig,
} from "@/types";
import { computeCohortAnalytics } from "@/lib/ruleEngine";

export type CohortAnalytics = ReturnType<typeof computeCohortAnalytics>;

export interface FacultyPayload {
  students: ClassifiedStudent[];
  analytics: CohortAnalytics;
  rules: RuleConfig;
  mentoringRecords: MentoringRecord[];
  datasets: DatasetEntry[];
}

export function useFacultyData() {
  const [data, setData] = useState<FacultyPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFaculty = useCallback(async () => {
    const res = await fetch("/api/faculty/students", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to load faculty data.");
    }
    return json as FacultyPayload;
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchFaculty();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [fetchFaculty]);

  useEffect(() => {
    let cancelled = false;
    fetchFaculty()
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
  }, [fetchFaculty]);

  return { data, loading, error, reload };
}
