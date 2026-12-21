"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  sendRecoveryEmail,
  getCurrentSessionUser,
  ROLE_ROUTES,
} from "@/lib/authService";
import { StrideLogo } from "@/app/components/StrideLogo";

type AuthMode = "login" | "register" | "forgot";

export default function AuthShell({
  initialMode = "login",
}: {
  initialMode?: AuthMode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === "forgot") {
        const res = await sendRecoveryEmail(email);
        if (res.error) return setError(res.error);
        setMessage("Password reset link sent to your email.");
        return;
      }

      if (mode === "register") {
        const res = await registerWithEmail(
          email,
          password,
          fullName,
          "student",
        );
        if (res.error) return setError(res.error);
        setMessage("Account created. Check your email or sign in.");
        setMode("login");
        return;
      }

      const res = await loginWithEmail(email, password);
      if (res.error) return setError(res.error);

      const sessionUser = await getCurrentSessionUser();
      router.replace(sessionUser ? ROLE_ROUTES[sessionUser.role] : "/student");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res.error) setError(res.error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#121215] border border-neutral-800 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <StrideLogo />
          <span className="text-[11px] text-neutral-400">STRIDE Auth</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === "register" && (
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0B0D] border border-neutral-800 text-white"
            />
          )}

          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0B0D] border border-neutral-800 text-white"
          />

          {mode !== "forgot" && (
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0B0D] border border-neutral-800 text-white"
            />
          )}

          {error && (
            <p className="text-[#ff6b5a] bg-[#E5252A]/15 border border-[#E5252A]/40 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {message && (
            <p className="text-emerald-400 bg-emerald-500/15 border border-emerald-500/40 rounded-lg px-3 py-2">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#E5252A] hover:bg-[#CC1E23] text-white font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account"
                  : "Send Reset Link"}
          </button>
        </form>

        {mode !== "forgot" && (
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 rounded-lg bg-[#16161A] hover:bg-[#1F1F25] border border-neutral-800 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            Continue with Google
          </button>
        )}

        <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-1">
          {mode === "login" ? (
            <>
              <button
                type="button"
                onClick={() => setMode("register")}
                className="hover:text-white cursor-pointer"
              >
                Create account
              </button>
              <button
                type="button"
                onClick={() => setMode("forgot")}
                className="hover:text-white cursor-pointer"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setMode("login")}
              className="hover:text-white cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
