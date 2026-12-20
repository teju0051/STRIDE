"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const DASHBOARD_ROUTES = ["/admin", "/faculty", "/student"];

export function triggerGlobalLoader() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("stride:show-loader"));
  }
}

export function hideGlobalLoader() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("stride:hide-loader"));
  }
}

export default function GlobalLoader() {
  const pathname = usePathname();
  const isDashboard = DASHBOARD_ROUTES.some((route) =>
    pathname?.startsWith(route),
  );

  const [mounted, setMounted] = useState(isDashboard);
  const [fading, setFading] = useState(false);

  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    if (unmountTimerRef.current) clearTimeout(unmountTimerRef.current);
  };

  // Auto-run ONLY on dashboard routes (/admin, /faculty, /student)
  useEffect(() => {
    clearTimers();

    if (!isDashboard) {
      setMounted(false);
      setFading(false);
      return;
    }

    setMounted(true);
    setFading(false);

    // Random duration between 2000ms (2s) and 4000ms (4s)
    const duration = Math.floor(Math.random() * 2001) + 2000;

    fadeTimerRef.current = setTimeout(() => {
      setFading(true);
      unmountTimerRef.current = setTimeout(() => {
        setMounted(false);
      }, 700);
    }, duration);

    return clearTimers;
  }, [pathname, isDashboard]);

  // Listen for manual trigger from Login page buttons
  useEffect(() => {
    const onShow = () => {
      clearTimers();
      setMounted(true);
      setFading(false);
    };

    const onHide = () => {
      clearTimers();
      setFading(true);
      unmountTimerRef.current = setTimeout(() => {
        setMounted(false);
      }, 700);
    };

    window.addEventListener("stride:show-loader", onShow);
    window.addEventListener("stride:hide-loader", onHide);
    return () => {
      window.removeEventListener("stride:show-loader", onShow);
      window.removeEventListener("stride:hide-loader", onHide);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      aria-busy={!fading}
      aria-label="Loading"
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 backdrop-blur-md transition-all duration-700 ease-out ${
        fading
          ? "opacity-0 scale-105 pointer-events-none"
          : "opacity-100 scale-100"
      }`}
    >
      <div className="relative flex items-center justify-center w-24 h-24">
        {/* Soft crimson/watermelon pulse glow */}
        <span className="absolute inset-0 rounded-full bg-[#E5252A]/30 blur-xl animate-pulse" />

        {/* Outer dashed crimson orbit ring */}
        <svg
          viewBox="0 0 80 80"
          className="absolute inset-0 w-24 h-24 animate-[spin_2.8s_linear_infinite]"
          fill="none"
        >
          <circle
            cx="40"
            cy="40"
            r="34"
            stroke="#E5252A"
            strokeWidth="2.2"
            strokeDasharray="20 12"
            strokeLinecap="round"
            opacity="0.9"
          />
          <circle
            cx="40"
            cy="40"
            r="26"
            stroke="#ff6b5a"
            strokeWidth="1.6"
            strokeDasharray="6 10"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>

        {/* Center 8-Ray Starburst (reverse spin) */}
        <svg
          viewBox="0 0 24 24"
          className="relative z-10 w-9 h-9 text-white animate-[spin_3.6s_linear_infinite_reverse]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <line x1="12" y1="2.5" x2="12" y2="21.5" />
          <line x1="2.5" y1="12" x2="21.5" y2="12" />
          <line x1="5.3" y1="5.3" x2="18.7" y2="18.7" />
          <line x1="18.7" y1="5.3" x2="5.3" y2="18.7" />
        </svg>
      </div>
    </div>
  );
}
