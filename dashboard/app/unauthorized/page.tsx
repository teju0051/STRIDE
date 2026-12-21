import React, { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogIn } from "lucide-react";
import { getServerSession } from "@/lib/authGuard";
import { getDashboardPathForRole } from "@/lib/session";

async function UnauthorizedContent({
  searchParams,
}: {
  searchParams: Promise<{
    required?: string;
    current?: string;
    attempted?: string;
  }>;
}) {
  const params = await searchParams;
  const session = await getServerSession();
  const currentRole = session?.role || params.current || "guest";
  const requiredRole = params.required || "authorized";
  const attempted = params.attempted || "that route";
  const returnHref = session
    ? getDashboardPathForRole(session.role)
    : "/login";

  return (
    <div className="w-full max-w-lg rounded-3xl bg-[#111115] border border-white/[0.10] p-8 sm:p-10 text-center shadow-[0_30px_90px_rgba(0,0,0,0.65)]">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E5252A]/15 border border-[#E5252A]/35 flex items-center justify-center text-[#ff6b5a]">
        <ShieldAlert className="w-7 h-7" />
      </div>

      <span className="inline-block mt-5 px-3 py-1 rounded-full bg-[#E5252A]/15 border border-[#E5252A]/30 text-[11px] font-semibold uppercase tracking-wider text-[#ff7066]">
        403 • Access Denied
      </span>

      <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-white">
        Unauthorized Portal Access
      </h1>

      <p className="mt-3 text-sm text-neutral-400 leading-relaxed">
        You attempted to open{" "}
        <code className="px-1.5 py-0.5 rounded bg-white/[0.06] text-neutral-200 font-mono text-xs">
          {attempted}
        </code>
        , which requires the{" "}
        <span className="font-semibold text-white capitalize">
          {requiredRole}
        </span>{" "}
        role. Your active session is signed in as{" "}
        <span className="font-semibold text-white capitalize">
          {currentRole}
        </span>
        .
      </p>

      <div className="mt-6 rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 text-left text-xs text-neutral-400 space-y-1.5">
        <p className="font-semibold text-neutral-200">
          Why am I seeing this?
        </p>
        <p>
          STRIDE enforces server-side Role-Based Access Control (RBAC) on every
          route and API endpoint. Student, Faculty, and Admin portals are
          strictly isolated to protect student academic records.
        </p>
      </div>

      <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href={returnHref}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          {session ? `Go to ${session.role} Dashboard` : "Go to Login"}
        </Link>
        <Link
          href="/login"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16161B] hover:bg-[#1F1F26] border border-white/[0.10] text-neutral-200 text-xs font-semibold transition"
        >
          <LogIn className="w-4 h-4" />
          Switch Account
        </Link>
      </div>
    </div>
  );
}

export default function UnauthorizedPage({
  searchParams,
}: {
  searchParams: Promise<{
    required?: string;
    current?: string;
    attempted?: string;
  }>;
}) {
  return (
    <main className="min-h-screen w-full bg-[#09090B] text-white flex flex-col items-center justify-center px-6 py-12 relative overflow-hidden">
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[300px] bg-[#E5252A]/15 blur-[130px] pointer-events-none" />
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2.5 text-sm font-semibold text-white"
      >
        <div className="w-7 h-7 rounded-md bg-white text-black flex items-center justify-center font-black text-xs">
          S
        </div>
        STRIDE
      </Link>
      <Suspense
        fallback={
          <div className="text-sm text-neutral-400">Checking access...</div>
        }
      >
        <UnauthorizedContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
