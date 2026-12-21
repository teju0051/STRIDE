import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/authGuard";
import FacultyShell from "../components/faculty/FacultyShell";

async function GuardedFacultyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/faculty/dashboard");
  }
  if (session.role !== "faculty") {
    redirect(
      `/unauthorized?required=faculty&current=${session.role}&attempted=/faculty`,
    );
  }
  return <FacultyShell user={session}>{children}</FacultyShell>;
}

export default function FacultyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] text-neutral-400 flex items-center justify-center text-xs">
          Verifying faculty session...
        </div>
      }
    >
      <GuardedFacultyLayout>{children}</GuardedFacultyLayout>
    </Suspense>
  );
}
