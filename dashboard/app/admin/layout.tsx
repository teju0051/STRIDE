import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/authGuard";
import AdminShell from "../components/admin/AdminShell";

async function GuardedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/admin/dashboard");
  }
  if (session.role !== "admin") {
    redirect(
      `/unauthorized?required=admin&current=${session.role}&attempted=/admin`,
    );
  }
  return <AdminShell user={session}>{children}</AdminShell>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#09090B] text-neutral-400 flex items-center justify-center text-xs">
          Verifying administrator session...
        </div>
      }
    >
      <GuardedAdminLayout>{children}</GuardedAdminLayout>
    </Suspense>
  );
}
