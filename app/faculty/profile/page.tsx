import React, { Suspense } from "react";
import { getServerSession } from "@/lib/authGuard";
import FacultyProfileView from "../../components/faculty/FacultyProfileView";

async function ProfileContent() {
  const user = await getServerSession();
  if (!user) return null;
  return <FacultyProfileView user={user} />;
}

export default function FacultyProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="text-xs text-neutral-400">Loading profile...</div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
