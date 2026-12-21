"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "@/lib/firebase";
import {
  triggerGlobalLoader,
  hideGlobalLoader,
} from "../GlobalLoader";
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
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

type AuthMode = "login" | "register" | "forgot";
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

export default function LoginForm({
  initialMode = "login",
}: {
  initialMode?: AuthMode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [mode, setMode] = useState<AuthMode>(
    searchParams.get("mode") === "register" ? "register" : initialMode,
  );
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const firebaseConfigured = isFirebaseConfigured;

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        const role = data?.user?.role as Role | undefined;
        if (role && !nextPath) {
          router.replace(`/${role}/dashboard`);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router, nextPath]);

  const finishRedirect = (
    redirectTo: string,
    userRole: string,
    userEmail: string,
  ) => {
    localStorage.setItem("melonpulse_role", userRole);
    localStorage.setItem("melonpulse_user", userEmail);
    const target =
      nextPath && nextPath.startsWith(`/${userRole}`) ? nextPath : redirectTo;
    router.push(target);
    router.refresh();
  };

  const handleDemoAccess = async (role: Role) => {
    setError(null);
    setNotice(null);
    setLoading(true);
    triggerGlobalLoader();
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to start demo session.");
      }
      localStorage.setItem("melonpulse_demo", "true");
      finishRedirect(data.redirectTo, data.user.role, data.user.email);
    } catch (err) {
      hideGlobalLoader();
      setError(
        err instanceof Error ? err.message : "Failed to start demo session.",
      );
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    if (!firebaseConfigured || !auth || !googleProvider) {
      setError(
        "Firebase Google Sign-In is not configured in .env.local yet. Use Email/Password login or 1-Click Demo Access below.",
      );
      return;
    }
    setLoading(true);
    triggerGlobalLoader();
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const res = await fetch("/api/auth/firebase-exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Role verification failed.");
      }
      localStorage.setItem("melonpulse_demo", "false");
      finishRedirect(data.redirectTo, data.user.role, data.user.email);
    } catch (err: unknown) {
      hideGlobalLoader();
      const message =
        err instanceof Error ? err.message : "Google sign-in failed.";
      setError(message.replace("Firebase: ", ""));
      setLoading(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === "forgot") {
        if (firebaseConfigured && auth) {
          await sendPasswordResetEmail(auth, email.trim());
        }
        setNotice(
          `If an account exists for ${email.trim()}, password reset instructions have been prepared.`,
        );
        setLoading(false);
        return;
      }

      triggerGlobalLoader();

      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: username, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Registration failed.");
        }
        if (firebaseConfigured && auth) {
          try {
            const cred = await createUserWithEmailAndPassword(
              auth,
              email,
              password,
            );
            if (username.trim()) {
              await updateProfile(cred.user, { displayName: username.trim() });
            }
          } catch {
            // Keep local server registration active
          }
        }
        localStorage.setItem("melonpulse_demo", "false");
        finishRedirect(data.redirectTo, data.user.role, data.user.email);
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("melonpulse_demo", "false");
        finishRedirect(data.redirectTo, data.user.role, data.user.email);
        return;
      }

      if (firebaseConfigured && auth) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await cred.user.getIdToken();
        const exRes = await fetch("/api/auth/firebase-exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        const exData = await exRes.json();
        if (!exRes.ok) {
          throw new Error(exData.error || "Role verification failed.");
        }
        localStorage.setItem("melonpulse_demo", "false");
        finishRedirect(exData.redirectTo, exData.user.role, exData.user.email);
        return;
      }

      throw new Error(data.error || "Invalid email or password.");
    } catch (err: unknown) {
      hideGlobalLoader();
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(message.replace("Firebase: ", ""));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col lg:flex-row">
      {/* LEFT 50% — AURORA WAVE PANEL */}
      <div className="relative w-full lg:w-1/2 min-h-[280px] lg:min-h-screen overflow-hidden bg-[#060507] flex flex-col justify-between p-8 sm:p-10 lg:p-12 select-none">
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
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-white text-black flex items-center justify-center font-black text-xs">
              S
            </div>
            <span className="text-sm font-semibold tracking-tight text-white">
              STRIDE
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-white/75 hover:text-white transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </Link>
        </div>

        <div className="relative z-10 mt-12 lg:mt-0 max-w-md">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.12]">
            Spot at-risk students
            <br />
            before they fall behind
          </h1>
          <p className="mt-4 text-xs sm:text-sm text-white/80 leading-relaxed">
            One unified portal for Students, Faculty, and Administrators. Your
            assigned role is verified server-side after authentication and
            redirects automatically to your workspace.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/35 border border-white/15 text-[11px] text-white/85 backdrop-blur-md">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            Signed HttpOnly Session • Server-Side RBAC
          </div>
        </div>
      </div>

      {/* RIGHT 50% — PURE BLACK AUTH PANEL */}
      <div className="w-full lg:w-1/2 min-h-screen bg-black flex items-center justify-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {mode === "login"
                ? "Sign in to STRIDE"
                : mode === "register"
                  ? "Create student account"
                  : "Reset password"}
            </h2>
            <p className="mt-1 text-xs text-neutral-400">
              {mode === "login"
                ? "Role is automatically detected from your verified account."
                : mode === "register"
                  ? "Self-registration creates a Student account. Faculty/Admin accounts are managed by Admin."
                  : "Enter your institutional email to receive recovery guidance."}
            </p>
          </div>

          {mode !== "forgot" && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-[#141416] hover:bg-[#1E1E22] border border-neutral-800 text-xs font-medium text-white transition cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {loading ? "Signing in..." : "Continue with Google"}
              </button>

              <p className="text-center text-xs font-medium text-neutral-400 mt-5 mb-2.5">
                1-Click Hackathon Demo Access (Server-Signed RBAC):
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoAccess("student")}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#141416] hover:bg-emerald-950/50 border border-neutral-800 hover:border-emerald-500/40 text-xs font-medium text-white transition cursor-pointer disabled:opacity-50"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />
                  Student
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoAccess("faculty")}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#141416] hover:bg-rose-950/50 border border-neutral-800 hover:border-[#E5252A]/40 text-xs font-medium text-white transition cursor-pointer disabled:opacity-50"
                >
                  <Users className="w-3.5 h-3.5 text-[#ff6b5a]" />
                  Faculty
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoAccess("admin")}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#141416] hover:bg-indigo-950/50 border border-neutral-800 hover:border-indigo-500/40 text-xs font-medium text-white transition cursor-pointer disabled:opacity-50"
                >
                  <UserCog className="w-3.5 h-3.5 text-indigo-400" />
                  Admin
                </button>
              </div>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-neutral-800" />
                <span className="text-[11px] text-neutral-500">
                  Or with Email
                </span>
                <div className="h-px flex-1 bg-neutral-800" />
              </div>
            </>
          )}

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-950/60 border border-red-800/70 text-xs text-red-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800/70 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-neutral-200 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Full name"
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
                  placeholder="demo.faculty@stride.edu"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-[#111113] border border-neutral-800 text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 transition"
                />
              </div>
            </div>

            {mode !== "forgot" && (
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
                {mode === "login" && (
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <label className="flex items-center gap-2 text-neutral-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="accent-[#E5252A]"
                      />
                      Remember session
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-neutral-400 hover:text-white cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {loading
                ? "Verifying..."
                : mode === "login"
                  ? "Login"
                  : mode === "register"
                    ? "Create Student Account"
                    : "Send Reset Instructions"}
            </button>
          </form>

          {mode === "login" && (
            <div className="mt-4 rounded-lg bg-[#0E0E11] border border-neutral-800/80 p-3 text-[11px] text-neutral-400 space-y-1">
              <p className="font-semibold text-neutral-300">Demo Credentials:</p>
              <p className="font-mono">demo.student@stride.edu / Stride@2026</p>
              <p className="font-mono">demo.faculty@stride.edu / Stride@2026</p>
              <p className="font-mono">demo.admin@stride.edu / Stride@2026</p>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-neutral-400">
            {mode === "login" ? (
              <>
                New student?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                    setNotice(null);
                  }}
                  className="font-semibold text-[#E5252A] hover:underline cursor-pointer"
                >
                  Create Account
                </button>
              </>
            ) : (
              <>
                Back to{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setNotice(null);
                  }}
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
