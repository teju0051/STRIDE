"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { ShieldCheck, Activity, Sparkles } from "lucide-react";

const PARTICLES = [
  { id: 1, top: "18%", left: "22%", size: 4, duration: 9, delay: 0 },
  { id: 2, top: "34%", left: "74%", size: 3, duration: 11, delay: 1.5 },
  { id: 3, top: "62%", left: "30%", size: 5, duration: 13, delay: 0.8 },
  { id: 4, top: "76%", left: "68%", size: 3, duration: 10, delay: 2.2 },
  { id: 5, top: "48%", left: "52%", size: 4, duration: 12, delay: 1.1 },
];

export default function CinematicHero() {
  const prefersReducedMotion = useReducedMotion();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 45, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 45, damping: 20 });

  const bgX = useTransform(smoothX, [-0.5, 0.5], ["2.5%", "-2.5%"]);
  const bgY = useTransform(smoothY, [-0.5, 0.5], ["2%", "-2%"]);
  const cardRotateX = useTransform(smoothY, [-0.5, 0.5], [5, -5]);
  const cardRotateY = useTransform(smoothX, [-0.5, 0.5], [-5, 5]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX / window.innerWidth - 0.5);
      mouseY.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY, prefersReducedMotion]);

  return (
    <div className="relative w-full h-full min-h-[320px] lg:min-h-screen overflow-hidden bg-slate-950 flex flex-col justify-between p-7 sm:p-10 lg:p-14 select-none">
      {/* Depth Layer 1: 3D Parallax Landscape Hero */}
      <motion.div
        style={
          prefersReducedMotion ? undefined : { x: bgX, y: bgY, scale: 1.08 }
        }
        initial={{ opacity: 0, scale: 1.12 }}
        animate={{ opacity: 1, scale: 1.08 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 z-0"
      >
        <Image
          src="/images/auth-hero.png"
          alt="STRIDE Edu 3D Architectural Campus"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-cover object-center"
        />
      </motion.div>

      {/* Depth Layer 2: Atmospheric Vignette & Subtle Watermelon Ambient Lighting */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/55" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-melon-coral/15 blur-3xl z-10 pointer-events-none" />
      <div className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-melon-rind/15 blur-3xl z-10 pointer-events-none" />

      {/* Depth Layer 3: Subtle Floating Atmospheric Particles */}
      {!prefersReducedMotion &&
        PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
            animate={{
              y: [0, -18, 0],
              opacity: [0.2, 0.75, 0.2],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute z-10 rounded-full bg-white/70 blur-[0.5px] pointer-events-none"
          />
        ))}

      {/* Top Brand Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-20 flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
            <span className="text-xl" aria-hidden="true">
              🍉
            </span>
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">
              STRIDE Edu
            </p>
            <p className="text-[11px] font-medium tracking-widest uppercase text-emerald-300/90">
              Academic Intelligence ERP
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-medium text-white/90">
          <Sparkles className="w-3 h-3 text-melon-coral" />
          Transparent Rule Engine v2.4
        </span>
      </motion.div>

      {/* Bottom Cinematic Headline & Floating 3D Glass Telemetry Cards */}
      <div className="relative z-20 mt-10 lg:mt-0 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl"
        >
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
            Precision Academic Support,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-300 via-white to-emerald-300">
              Built for Clarity.
            </span>
          </h1>
          <p className="mt-3.5 text-sm sm:text-base text-slate-300/90 leading-relaxed max-w-lg">
            Identify at-risk students early using explainable IF-THEN rules,
            multi-assessment trend detection, and real-time faculty mentoring
            workflows.
          </p>
        </motion.div>

        {/* Floating 3D Perspective Info Cards (Hidden on very small screens to keep mobile clean) */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX: cardRotateX,
                  rotateY: cardRotateY,
                  transformPerspective: 900,
                }
          }
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="hidden sm:grid grid-cols-2 gap-3.5 max-w-lg"
        >
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <Activity className="w-4 h-4" />
              Live Trend Detection
            </div>
            <p className="mt-1.5 text-xs text-slate-200/85 leading-relaxed">
              Flags 3-test performance drops and explains every priority tier in
              plain language.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Decision-Support Only
            </div>
            <p className="mt-1.5 text-xs text-slate-200/85 leading-relaxed">
              100% anonymized student records. Zero automated academic
              penalties.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
