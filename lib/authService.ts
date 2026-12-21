import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type AppRole = "admin" | "faculty" | "student";

export interface SessionUser {
  user: User;
  role: AppRole;
  fullName: string;
}

export const ROLE_ROUTES: Record<AppRole, string> = {
  admin: "/admin",
  faculty: "/faculty",
  student: "/student",
};

export function normalizeRole(raw?: string | null): AppRole {
  const val = (raw || "").trim().toLowerCase();
  if (val === "admin") return "admin";
  if (val === "faculty" || val === "teacher") return "faculty";
  return "student";
}

export function mapAuthError(message?: string): string {
  const msg = (message || "").toLowerCase();
  if (msg.includes("invalid login credentials"))
    return "Invalid email or password.";
  if (msg.includes("email not confirmed"))
    return "Please confirm your email before signing in.";
  if (msg.includes("user already registered"))
    return "An account with this email already exists.";
  if (msg.includes("password should be at least"))
    return "Password must be at least 6 characters.";
  return message || "Authentication failed. Please try again.";
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) return { data: null, error: mapAuthError(error.message) };
  return { data, error: null };
}

export const loginWithEmail = signInWithEmail;

export async function registerWithEmail(
  email: string,
  password: string,
  fullName: string,
  role: AppRole = "student",
) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: { full_name: fullName.trim(), role },
    },
  });
  if (error) return { data: null, error: mapAuthError(error.message) };

  if (data.user) {
    await supabase.from("profiles").upsert(
      {
        id: data.user.id,
        email: cleanEmail,
        role,
        full_name: fullName.trim() || cleanEmail.split("@")[0],
      },
      { onConflict: "id" },
    );
  }
  return { data, error: null };
}

export async function loginWithGoogle(redirectTo?: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectTo || `${origin}/auth/callback`,
    },
  });
  if (error) return { data: null, error: mapAuthError(error.message) };
  return { data, error: null };
}

export async function sendRecoveryEmail(email: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${origin}/login` },
  );
  if (error) return { error: mapAuthError(error.message) };
  return { error: null };
}

export async function signOutUser() {
  await supabase.auth.signOut();
}

export async function getCurrentSessionUser(): Promise<SessionUser | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const email = (data.user.email || "").trim().toLowerCase();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", data.user.id)
    .maybeSingle();

  const role: AppRole =
    email === "tejas@zentech.in"
      ? "admin"
      : normalizeRole(
          profile?.role || (data.user.user_metadata?.role as string),
        );

  const fullName =
    profile?.full_name?.trim() ||
    (data.user.user_metadata?.full_name as string | undefined)?.trim() ||
    email.split("@")[0] ||
    "User";

  return { user: data.user, role, fullName };
}
