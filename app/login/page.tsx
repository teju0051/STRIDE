import React, { Suspense } from "react";
import LoginForm from "../components/auth/LoginForm";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-black text-white flex items-center justify-center text-xs text-neutral-400">
          Loading authentication portal...
        </div>
      }
    >
      <LoginForm initialMode="login" />
    </Suspense>
  );
}
