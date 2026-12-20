"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  GraduationCap,
  LogOut,
  CalendarCheck,
  BookOpen,
  ClipboardList,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";

export default function StudentPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>("");

  useEffect(() => {
    const storedEmail = localStorage.getItem("melonpulse_user");
    const isDemo = localStorage.getItem("melonpulse_demo") === "true";
    if (storedEmail) {
      setUserEmail(storedEmail);
    } else if (isDemo) {
      setUserEmail("demo.student@melonpulse.edu");
    }
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore if in demo mode
    }
    localStorage.removeItem("melonpulse_role");
    localStorage.removeItem("melonpulse_demo");
    localStorage.removeItem("melonpulse_user");
    router.push("/login");
  };

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col">
      {/* Top Navbar */}
      <header className="w-full border-b border-neutral-800 px-6 sm:px-10 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-white text-black flex items-center justify-center font-black text-xs">
            M
          </div>
          <span className="text-sm font-semibold tracking-tight">
            MelonPulse
          </span>
          <span className="ml-2 px-2 py-0.5 rounded bg-[#E5252A]/15 border border-[#E5252A]/40 text-[11px] font-medium text-[#ff6b5a]">
            Student Portal
          </span>
        </Link>

        <div className="flex items-center gap-4">
          {userEmail && (
            <span className="hidden sm:inline text-xs text-neutral-400">
              {userEmail}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141416] hover:bg-[#1E1E22] border border-neutral-800 text-xs font-medium text-neutral-200 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </header>

      {/* Main Placeholder Content */}
      <main className="flex-1 w-full px-6 sm:px-10 py-10 flex flex-col gap-8">
        {/* Hero Banner */}
        <div className="rounded-xl bg-[#111113] border border-neutral-800 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#ff6b5a] mb-2">
              <GraduationCap className="w-4 h-4" />
              Student Dashboard
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              This is the Student Page
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-neutral-400 max-w-xl">
              Placeholder view for the MelonPulse student portal. Attendance
              trends, exam marks, assignment status, and advisor alerts will
              appear here.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-xs font-semibold text-white transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>

        {/* Placeholder Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#111113] border border-neutral-800 p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-3">
              <span>Attendance</span>
              <CalendarCheck className="w-4 h-4 text-[#ff6b5a]" />
            </div>
            <p className="text-2xl font-bold">--%</p>
            <p className="mt-1 text-[11px] text-neutral-500">
              Placeholder metric
            </p>
          </div>

          <div className="rounded-xl bg-[#111113] border border-neutral-800 p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-3">
              <span>Exam Average</span>
              <BookOpen className="w-4 h-4 text-[#ff6b5a]" />
            </div>
            <p className="text-2xl font-bold">-- / 100</p>
            <p className="mt-1 text-[11px] text-neutral-500">
              Placeholder metric
            </p>
          </div>

          <div className="rounded-xl bg-[#111113] border border-neutral-800 p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-3">
              <span>Assignments</span>
              <ClipboardList className="w-4 h-4 text-[#ff6b5a]" />
            </div>
            <p className="text-2xl font-bold">0 Pending</p>
            <p className="mt-1 text-[11px] text-neutral-500">
              Placeholder metric
            </p>
          </div>

          <div className="rounded-xl bg-[#111113] border border-neutral-800 p-5">
            <div className="flex items-center justify-between text-neutral-400 text-xs mb-3">
              <span>Standing</span>
              <ShieldCheck className="w-4 h-4 text-[#ff6b5a]" />
            </div>
            <p className="text-2xl font-bold">On Track</p>
            <p className="mt-1 text-[11px] text-neutral-500">
              Rule-based status
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
