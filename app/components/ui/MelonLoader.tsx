"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface MelonLoaderProps {
  label?: string;
  sublabel?: string;
  theme?: "light" | "dark";
  fullscreen?: boolean;
}

export default function MelonLoader({
  label = "Calibrating Rule Engine",
  sublabel = "Anonymized decision-support telemetry",
  theme = "light",
  fullscreen = false,
}: MelonLoaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const isDark = theme === "dark";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        fullscreen ? "fixed inset-0 z-50 backdrop-blur-md" : "w-full py-12"
      } flex flex-col items-center justify-center px-6 select-none ${
        isDark ? "bg-[#09090B]/85 text-white" : "bg-[#F8FAFC]/85 text-slate-900"
      }`}
    >
      <div className="relative w-24 h-24 flex items-center justify-center">
        <div
          className={`absolute inset-2 rounded-full blur-xl pointer-events-none ${
            isDark ? "bg-[#FF4D6D]/25" : "bg-[#FF4D6D]/15"
          }`}
        />

        <motion.svg
          viewBox="0 0 96 96"
          className="absolute inset-0 w-full h-full"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
          aria-hidden="true"
        >
          <circle
            cx="48"
            cy="48"
            r="42"
            fill="none"
            stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"}
            strokeWidth="3"
          />
          <circle
            cx="48"
            cy="48"
            r="42"
            fill="none"
            stroke="url(#melonOrbitGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="68 200"
          />
          <defs>
            <linearGradient
              id="melonOrbitGrad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="55%" stopColor="#FF4D6D" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
        </motion.svg>

        <motion.svg
          viewBox="0 0 64 64"
          className="relative z-10 w-12 h-12"
          animate={
            prefersReducedMotion
              ? undefined
              : { rotate: -360, scale: [1, 1.06, 1] }
          }
          transition={{
            rotate: { duration: 4.5, repeat: Infinity, ease: "linear" },
            scale: { duration: 1.6, repeat: Infinity, ease: "easeInOut" },
          }}
          aria-hidden="true"
        >
          <path d="M32 8 A24 24 0 0 1 56 32 L32 32 Z" fill="#10B981" />
          <path d="M32 12 A20 20 0 0 1 52 32 L32 32 Z" fill="#ECFDF5" />
          <path d="M32 15 A17 17 0 0 1 49 32 L32 32 Z" fill="#FF4D6D" />
          <circle cx="38" cy="24" r="1.4" fill="#0F172A" />
          <circle cx="43" cy="28" r="1.4" fill="#0F172A" />
          <circle cx="35" cy="29" r="1.3" fill="#0F172A" />
        </motion.svg>
      </div>

      <p className="mt-4 text-sm font-bold tracking-tight">{label}</p>
      <p
        className={`mt-1 text-xs ${isDark ? "text-neutral-400" : "text-slate-500"}`}
      >
        {sublabel}
      </p>

      <div
        className={`mt-3 w-36 h-1 rounded-full overflow-hidden ${
          isDark ? "bg-white/10" : "bg-slate-200"
        }`}
      >
        <motion.div
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#10B981] via-[#FF4D6D] to-[#F59E0B]"
          animate={prefersReducedMotion ? undefined : { x: ["-100%", "200%"] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
    </div>
  );
}
