"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  signInWithEmail,
  getCurrentSessionUser,
  ROLE_ROUTES,
} from "@/lib/authService";
import {
  triggerGlobalLoader,
  hideGlobalLoader,
} from "../components/GlobalLoader";
import { Mail, Lock, Eye, EyeOff, ChevronLeft } from "lucide-react";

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

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    triggerGlobalLoader();

    try {
      const res = await signInWithEmail(email.trim(), password);
      if (res?.error) {
        throw new Error(res.error);
      }

      const sessionUser = await getCurrentSessionUser();
      const redirectTo =
        sessionUser && sessionUser.role in ROLE_ROUTES
          ? ROLE_ROUTES[sessionUser.role]
          : "/student";

      router.replace(redirectTo);
    } catch (err: unknown) {
      let message = "Invalid email or password.";

      if (
        err instanceof TypeError &&
        err.message.toLowerCase().includes("fetch")
      ) {
        message =
          "Unable to reach the authentication server. Check your internet connection, API/Supabase URL, or ad blocker.";
      } else if (err instanceof Error && err.message) {
        message = err.message;
      }

      setError(message);
    } finally {
      hideGlobalLoader();
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col lg:flex-row">
      {/* ================================================================ */}
      {/* LEFT 50%  AURORA WAVE PANEL                                      */}
      {/* ================================================================ */}
      <div className="relative w-full lg:w-1/2 min-h-[320px] lg:min-h-screen overflow-hidden bg-[#060507] flex flex-col justify-between p-8 sm:p-10 lg:p-12 select-none">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_15%,#050507_0%,#090608_45%,transparent_75%)] z-[2]" />
          <div className="absolute top-[12%] left-[20%] w-[70%] h-[45%] rounded-full bg-[#4A1219]/60 blur-[95px]" />
          <div className="absolute -bottom-[18%] -left-[15%] w-[130%] h-[58%] -rotate-12 rounded-[100%] bg-gradient-to-r from-[#FF141E] via-[#E10B17] to-[#B91C1C] blur-[80px] opacity-95" />
          <div className="absolute -bottom-[14%] -right-[12%] w-[75%] h-[62%] -rotate-[26deg] rounded-[100%] bg-gradient-to-tr from-[#F97316] via-[#FDBA74] to-[#FEF08A]/80 blur-[85px] opacity-85" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#B90E16]/80 via-[#DC141E]/30 to-transparent" />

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

        <div className="relative z-10 flex items-center justify-between">
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-label="STRIDE"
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
      {/* RIGHT 50%  PURE BLACK AUTH PANEL                                 */}
      {/* ================================================================ */}
      <div className="w-full lg:w-1/2 min-h-screen bg-black flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-6">
            <div className="flex justify-center mb-5">
              <Link href="/" className="inline-block">
                <img
                  src="https://www.image2url.com/r2/default/images/1797906070921-f9bd5e37-faa6-4812-965a-0db0c04c91a6.jpg"
                  alt="STRIDE Logo"
                  className="h-10 w-auto rounded-md object-contain"
                />
              </Link>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Sign in
            </h2>
            <p className="mt-1 text-xs text-neutral-400">
              Enter your assigned email ID and password to continue.
            </p>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-950/60 border border-red-800/70 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-200 mb-1.5">
                Email ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@zentech.in"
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
                  autoComplete="current-password"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>

          <p className="mt-5 text-[11px] text-neutral-500 leading-relaxed">
            By continuing, you agree to the{" "}
            <span className="underline text-neutral-400">Terms of Service</span>
            . Decision-support tool only all student records are anonymized.
          </p>
        </div>
      </div>
    </div>
  );
}
