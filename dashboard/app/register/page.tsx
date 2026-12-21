import React, { Suspense } from "react";
import LoginForm from "../components/auth/LoginForm";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-black text-white flex items-center justify-center text-xs text-neutral-400">
          Loading registration portal...
        </div>
      }
    >
      <LoginForm initialMode="register" />
    </Suspense>
  );
}
