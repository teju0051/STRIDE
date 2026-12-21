"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AppNotification,
  ClassifiedStudent,
  MentoringRecord,
  RuleConfig,
} from "@/types";

export interface StudentPayload {
  student: ClassifiedStudent;
  rules: RuleConfig;
  notifications: AppNotification[];
  mentoringRecords: MentoringRecord[];
  profile: {
    uid: string;
    name: string;
    email: string;
    role: string;
    studentId: string;
    cohort: string;
    department: string;
  };
}

export function useStudentData() {
  const [data, setData] = useState<StudentPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStudent = useCallback(async () => {
    const res = await fetch("/api/student/me", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to load student data.");
    }
    return json as StudentPayload;
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await fetchStudent();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [fetchStudent]);

  useEffect(() => {
    let cancelled = false;
    fetchStudent()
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
  }, [fetchStudent]);

  return { data, loading, error, reload };
}
