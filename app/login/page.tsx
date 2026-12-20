"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronLeft,
  Users,
  UserCog,
  GraduationCap,
} from "lucide-react";

type AuthMode = "login" | "register";
type Role = "faculty" | "admin" | "student";

const LIGHT_STREAKS = [
  { id: 1, left: "10%", height: "42%" },
  { id: 2, left: "22%", height: "28%" },
  { id: 3, left: "34%", height: "35%" },
  { id: 4, left: "48%", height: "22%" },
  { id: 5, left: "62%", height: "30%" },
  { id: 6, left: "74%", height: "48%" },
  { id: 7, left: "86%", height: "26%" },
];

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleDemoAccess = (role: Role) => {
    localStorage.setItem("melonpulse_role", role);
    localStorage.setItem("melonpulse_demo", "true");
    router.push(`/${role}`);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Runs in demo mode until Firebase is connected
    handleDemoAccess("faculty");
  };

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col lg:flex-row">
      {/* ================================================================ */}
      {/* LEFT 50%  AURORA WAVE PANEL                                     */}
      {/* ================================================================ */}
      <div className="relative w-full lg:w-1/2 min-h-[320px] lg:min-h-screen overflow-hidden bg-[#060507] flex flex-col justify-between p-8 sm:p-10 lg:p-12 select-none">
        {/* Aurora Wave Backdrop */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_15%,#050507_0%,#090608_45%,transparent_75%)] z-[2]" />
          <div className="absolute top-[12%] left-[20%] w-[70%] h-[45%] rounded-full bg-[#4A1219]/60 blur-[95px]" />
          <div className="absolute -bottom-[18%] -left-[15%] w-[130%] h-[58%] -rotate-12 rounded-[100%] bg-gradient-to-r from-[#FF141E] via-[#E10B17] to-[#B91C1C] blur-[80px] opacity-95" />
          <div className="absolute -bottom-[14%] -right-[12%] w-[75%] h-[62%] -rotate-[26deg] rounded-[100%] bg-gradient-to-tr from-[#F97316] via-[#FDBA74] to-[#FEF08A]/80 blur-[85px] opacity-85" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#B90E16]/80 via-[#DC141E]/30 to-transparent" />

          {/* Vertical Hairline Light Streaks */}
          <div className="absolute inset-0 z-[3]">
            {LIGHT_STREAKS.map((streak) => (
              <div
                key={streak.id}
                style={{ left: streak.left, height: streak.height }}
                className="absolute bottom-0 w-px bg-gradient-to-t from-white/5 via-rose-200/30 to-white/70 opacity-50"
              >
                <span className="absolute -top-0.5 -left-[1.5px] w-[3px] h-[3px] rounded-full bg-white shadow-[0_0_6px_2px_rgba(255,220,200,0.85)]" />
              </div>
            ))}
          </div>
        </div>

        {/* Top Row: Minimalist Starburst Logo + Back Link */}
        <div className="relative z-10 flex items-center justify-between">
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-label="MelonPulse Edu"
          >
            <line x1="12" y1="2" x2="12" y2="22" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
          </svg>

          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-white/75 hover:text-white transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </Link>
        </div>

        {/* Bottom-Left Headline & Subtitle */}
        <div className="relative z-10 mt-16 lg:mt-0 max-w-md">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12]">
            Spot at-risk students
            <br />
            before they fall behind
          </h1>
          <p className="mt-4 text-xs sm:text-sm text-white/80 leading-relaxed">
            Analyze attendance, exam marks, and assignment trends with
            transparent rule-based scoring so faculty can focus mentoring where
            it matters most.
          </p>
        </div>
      </div>

      {/* ================================================================ */}
      {/* RIGHT 50%  PURE BLACK AUTH PANEL                                */}
      {/* ================================================================ */}
      <div className="w-full lg:w-1/2 min-h-screen bg-black flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-[380px]">
          {/* 1-Click Demo Row (Matches top 3-button slot in reference) */}
          <p className="text-center text-xs font-medium text-neutral-300 mb-3">
            1-Click Demo Access:
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemoAccess("faculty")}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#141416] hover:bg-[#1E1E22] border border-neutral-800 text-xs font-medium text-white transition cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-neutral-300" />
              Faculty
            </button>
            <button
              type="button"
              onClick={() => handleDemoAccess("admin")}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#141416] hover:bg-[#1E1E22] border border-neutral-800 text-xs font-medium text-white transition cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5 text-neutral-300" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => handleDemoAccess("student")}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#141416] hover:bg-[#1E1E22] border border-neutral-800 text-xs font-medium text-white transition cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5 text-neutral-300" />
              Student
            </button>
          </div>

          {/* Or Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-neutral-800" />
            <span className="text-[11px] text-neutral-500">Or</span>
            <div className="h-px flex-1 bg-neutral-800" />
          </div>

          {/* Form */}
          <form onSubmit={handleFormSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-neutral-200 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-[#111113] border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-200 mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-[#111113] border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-lg bg-[#111113] border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-neutral-500">
                Minimum length is 8 characters.
              </p>
            </div>

            {/* Primary Red Button */}
            <button
              type="submit"
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition cursor-pointer"
            >
              {mode === "login" ? "Login" : "Sign Up"}
            </button>
          </form>

          {/* Terms Note */}
          <p className="mt-4 text-[11px] text-neutral-500 leading-relaxed">
            By continuing, you agree to the{" "}
            <span className="underline text-neutral-400">Terms of Service</span>
            . Decision-support tool only all student records are anonymized.
          </p>

          {/* Bottom Mode Toggle */}
          <p className="mt-8 text-center text-xs text-neutral-400">
            {mode === "login" ? (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className="font-semibold text-[#E5252A] hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="font-semibold text-[#E5252A] hover:underline cursor-pointer"
                >
                  Login
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
