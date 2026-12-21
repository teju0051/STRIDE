import { supabase } from "@/lib/supabase";

export type UserRole = "admin" | "faculty" | "student";

export const ROLE_ROUTES: Record<UserRole, string> = {
  admin: "/admin",
  faculty: "/faculty",
  student: "/student",
};

const DEFAULT_ROLE_BY_EMAIL: Record<string, UserRole> = {
  "tejas@zentech.in": "admin",
  "parth@zentech.in": "faculty",
  "faculty@zentech.in": "faculty",
  "aditya@zentech.in": "student",
  "student@zentech.in": "student",
};

export function normalizeRole(value: unknown, email?: string | null): UserRole {
  if (value === "admin" || value === "faculty" || value === "student") {
    return value;
  }
  if (email) {
    const mapped = DEFAULT_ROLE_BY_EMAIL[email.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  return "student";
}

export async function signInWithEmail(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) throw error;
  if (!data.user) throw new Error("Unable to load user session.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", data.user.id)
    .maybeSingle();

  const role = normalizeRole(
    profile?.role ?? data.user.user_metadata?.role,
    cleanEmail,
  );

  return {
    user: data.user,
    session: data.session,
    role,
    fullName:
      profile?.full_name ??
      data.user.user_metadata?.full_name ??
      cleanEmail.split("@")[0],
    redirectTo: ROLE_ROUTES[role],
  };
}

export async function getCurrentSessionUser() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", session.user.id)
    .maybeSingle();

  const role = normalizeRole(
    profile?.role ?? session.user.user_metadata?.role,
    session.user.email,
  );

  return {
    user: session.user,
    session,
    role,
    fullName:
      profile?.full_name ??
      session.user.user_metadata?.full_name ??
      session.user.email?.split("@")[0] ??
      "User",
  };
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
