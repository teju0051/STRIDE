"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
  UserCog,
  GraduationCap,
} from "lucide-react";
import CinematicHero from "./CinematicHero";
import {
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  sendRecoveryEmail,
  mapAuthError,
} from "@/lib/authService";

type AuthMode = "login" | "register" | "forgot";
type Role = "faculty" | "admin" | "student";

const ROLES: {
  id: Role;
  label: string;
  route: string;
  icon: React.ElementType;
}[] = [
  { id: "faculty", label: "Faculty", route: "/faculty", icon: Users },
  { id: "admin", label: "Admin", route: "/admin", icon: UserCog },
  { id: "student", label: "Student", route: "/student", icon: GraduationCap },
];

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score; // 0 to 4
}

export default function AuthShell() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [role, setRole] = useState<Role>("faculty");

  // Form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const strengthLabel = ["Weak", "Fair", "Good", "Strong", "Very Strong"][
    strength
  ];
  const strengthColor = [
    "bg-slate-200",
    "bg-rose-500",
    "bg-amber-500",
    "bg-emerald-400",
    "bg-emerald-500",
  ][strength];

  const switchMode = (next: AuthMode) => {
    setError(null);
    setSuccessMsg(null);
    setMode(next);
  };

  const navigateToRole = (targetRole: Role, isDemo = false) => {
    localStorage.setItem("melonpulse_role", targetRole);
    localStorage.setItem("melonpulse_demo", isDemo ? "true" : "false");
    const route = ROLES.find((r) => r.id === targetRole)?.route ?? "/faculty";
    router.push(route);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (!acceptTerms) {
        setError("Please accept the Terms & Privacy Policy to continue.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "login") {
        await loginWithEmail(email, password, rememberMe);
        navigateToRole(role, false);
      } else if (mode === "register") {
        await registerWithEmail(fullName, email, password);
        setSuccessMsg("Account created! Redirecting to your workspace...");
        setTimeout(() => navigateToRole(role, false), 900);
      } else if (mode === "forgot") {
        await sendRecoveryEmail(email);
        setSuccessMsg(
          `Password recovery link sent to ${email}. Check your inbox or spam folder.`,
        );
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      navigateToRole(role, false);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex flex-col lg:flex-row overflow-x-hidden">
      {/* LEFT SECTION  CINEMATIC 3D HERO */}
      <div className="w-full lg:w-[58%] xl:w-[60%] relative">
        <CinematicHero />
      </div>

      {/* RIGHT SECTION  GLASSMORPHIC AUTHENTICATION PANEL */}
      <div className="w-full lg:w-[42%] xl:w-[40%] relative flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        {/* Subtle Ambient Glow behind Auth Card */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-melon-coral/10 rounded-full blur-3xl pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-md rounded-3xl bg-white/[0.06] backdrop-blur-2xl border border-white/12 shadow-[0_24px_80px_rgba(0,0,0,0.55)] p-7 sm:p-9 text-white"
        >
          {/* Role Selector (Shown on Login & Register) */}
          {mode !== "forgot" && (
            <div className="mb-6 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.06] border border-white/10">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-melon-coral text-white shadow-md shadow-rose-500/25"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {r.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Animated Form Views */}
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              {/* Heading */}
              <div className="mb-6">
                {mode === "forgot" && (
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white mb-4 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Sign In
                  </button>
                )}
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  {mode === "login" && "Welcome back"}
                  {mode === "register" && "Create your account"}
                  {mode === "forgot" && "Reset your password"}
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  {mode === "login" &&
                    `Sign in to access the ${role.charAt(0).toUpperCase() + role.slice(1)} ERP workspace.`}
                  {mode === "register" &&
                    "Set up your institutional credentials in seconds."}
                  {mode === "forgot" &&
                    "Enter your email and we’ll send a secure recovery link."}
                </p>
              </div>

              {/* Error / Success Banners */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </motion.div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "register" && (
                  <div className="relative">
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 text-sm rounded-xl bg-white/[0.05] border border-white/15 text-white focus:outline-none focus:border-melon-coral focus:ring-2 focus:ring-melon-coral/25 transition"
                    />
                    <label
                      htmlFor="fullName"
                      className="absolute left-4 top-2 text-[11px] font-medium text-slate-400 transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-rose-300 pointer-events-none"
                    >
                      Full Name
                    </label>
                  </div>
                )}

                {/* Email Field */}
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder=" "
                    className="peer w-full px-4 pt-5 pb-2 text-sm rounded-xl bg-white/[0.05] border border-white/15 text-white focus:outline-none focus:border-melon-coral focus:ring-2 focus:ring-melon-coral/25 transition"
                  />
                  <label
                    htmlFor="email"
                    className="absolute left-4 top-2 text-[11px] font-medium text-slate-400 transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-rose-300 pointer-events-none"
                  >
                    Institutional Email
                  </label>
                </div>

                {/* Password Field */}
                {mode !== "forgot" && (
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 pr-11 text-sm rounded-xl bg-white/[0.05] border border-white/15 text-white focus:outline-none focus:border-melon-coral focus:ring-2 focus:ring-melon-coral/25 transition"
                    />
                    <label
                      htmlFor="password"
                      className="absolute left-4 top-2 text-[11px] font-medium text-slate-400 transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-rose-300 pointer-events-none"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                )}

                {/* Password Strength Meter (Register Only) */}
                {mode === "register" && password.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 rounded-full transition-all ${
                            strength >= level ? strengthColor : "bg-white/10"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Password strength:{" "}
                      <span className="font-semibold text-white">
                        {strengthLabel}
                      </span>
                    </p>
                  </div>
                )}

                {/* Confirm Password (Register Only) */}
                {mode === "register" && (
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder=" "
                      className="peer w-full px-4 pt-5 pb-2 text-sm rounded-xl bg-white/[0.05] border border-white/15 text-white focus:outline-none focus:border-melon-coral focus:ring-2 focus:ring-melon-coral/25 transition"
                    />
                    <label
                      htmlFor="confirmPassword"
                      className="absolute left-4 top-2 text-[11px] font-medium text-slate-400 transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-rose-300 pointer-events-none"
                    >
                      Confirm Password
                    </label>
                  </div>
                )}

                {/* Remember Me + Forgot Password (Login Only) */}
                {mode === "login" && (
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-white/20 bg-white/10 accent-melon-rind"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="font-medium text-rose-300 hover:text-rose-200 transition cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {/* Terms Acceptance (Register Only) */}
                {mode === "register" && (
                  <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="mt-0.5 rounded border-white/20 bg-white/10 accent-melon-rind"
                    />
                    <span>
                      I agree to the{" "}
                      <span className="text-white underline underline-offset-2">
                        Terms of Service
                      </span>{" "}
                      and{" "}
                      <span className="text-white underline underline-offset-2">
                        Privacy Policy
                      </span>
                      .
                    </span>
                  </label>
                )}

                {/* Primary 3D Lift Submit Button */}
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-melon-rind to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-sm font-semibold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      {mode === "login" && "Sign In"}
                      {mode === "register" && "Create Account"}
                      {mode === "forgot" && "Send Recovery Link"}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </form>

              {/* Google Auth & Mode Switcher */}
              {mode !== "forgot" && (
                <>
                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-[11px] uppercase tracking-wider text-slate-400">
                      or continue with
                    </span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <motion.button
                    whileHover={{ y: -1.5 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleGoogle}
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 text-sm font-medium text-white flex items-center justify-center gap-2.5 transition cursor-pointer"
                  >
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                    </svg>
                    Google
                  </motion.button>

                  {/* 1-Click Hackathon Demo Access */}
                  <div className="mt-5 pt-4 border-t border-white/10">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 text-center mb-2.5">
                      Hackathon 1-Click Demo Access
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {ROLES.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => navigateToRole(r.id, true)}
                          className="py-1.5 rounded-lg bg-white/[0.04] hover:bg-melon-coral/20 border border-white/10 hover:border-melon-coral/40 text-xs font-medium text-slate-200 transition cursor-pointer"
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Switch Login / Register */}
                  <p className="mt-6 text-center text-xs text-slate-400">
                    {mode === "login" ? (
                      <>
                        New to MelonPulse Edu?{" "}
                        <button
                          type="button"
                          onClick={() => switchMode("register")}
                          className="font-semibold text-white hover:text-rose-300 transition cursor-pointer"
                        >
                          Create an account
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{" "}
                        <button
                          type="button"
                          onClick={() => switchMode("login")}
                          className="font-semibold text-white hover:text-rose-300 transition cursor-pointer"
                        >
                          Sign in
                        </button>
                      </>
                    )}
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
