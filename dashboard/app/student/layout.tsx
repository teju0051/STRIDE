import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/authGuard";
import StudentShell from "../components/student/StudentShell";

async function GuardedStudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/student/dashboard");
  }
  if (session.role !== "student") {
    redirect(
      `/unauthorized?required=student&current=${session.role}&attempted=/student`,
    );
  }
  return <StudentShell user={session}>{children}</StudentShell>;
}

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] text-neutral-400 flex items-center justify-center text-xs">
          Verifying student session...
        </div>
      }
    >
      <GuardedStudentLayout>{children}</GuardedStudentLayout>
    </Suspense>
  );
}
