"use client";

import React from "react";
import Link from "next/link";
import SoffitBackground from "./components/SoffitBackground";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Plus,
  Grid2X2,
  SlidersHorizontal,
  FileSpreadsheet,
  TrendingDown,
  Layers,
  ShieldCheck,
  ArrowUpRight,
  UploadCloud,
  Cpu,
  HeartHandshake,
} from "lucide-react";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Guardrails", href: "#guardrails" },
];

const STEPS = [
  {
    step: "01",
    title: "Upload CSV or Enter Manually",
    desc: "Drop in anonymized class records (ID, attendance %, marks, assignments) or add a student manually in seconds.",
    icon: UploadCloud,
  },
  {
    step: "02",
    title: "Transparent Rule Classification",
    desc: "The IF-THEN engine sorts students into High, Moderate, or Low Support Priority and explains the exact reason for every flag.",
    icon: Cpu,
  },
  {
    step: "03",
    title: "Mentor & Track Progress",
    desc: "Inspect declining trends, log faculty mentoring notes, export reports, and share supportive goals with students.",
    icon: HeartHandshake,
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen w-full bg-[#090606] text-white selection:bg-[#FF4D2D] selection:text-white">
      {/* ================================================================ */}
      {/* 1. HERO SECTION                                                  */}
      {/* ================================================================ */}
      <section className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-7">
        {/* WebGL2 Soffit Gradient Backdrop */}
        <SoffitBackground />

        {/* Subtle scrim for white text legibility */}
        <div className="absolute inset-0 pointer-events-none bg-black/15" />

        {/* Top Nav */}
        {/* Top Nav */}
        <header className="relative z-10 w-full flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="https://www.image2url.com/r2/default/images/1797905786835-18e76e67-8a57-4dd6-8a23-f71aef3f5c58.jpg"
              alt="STRIDE Icon"
              className="h-8 w-8 rounded-md object-contain shrink-0"
            />
            <img
              src="https://www.image2url.com/r2/default/images/1797906070921-f9bd5e37-faa6-4812-965a-0db0c04c91a6.jpg"
              alt="STRIDE Logo"
              className="hidden sm:block h-7 w-auto rounded-md object-contain shrink-0"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-xs font-medium text-white/80 hover:text-white transition"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-xs font-medium text-white/90 hover:text-white transition shrink-0"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            Log In
          </Link>
        </header>

        {/* Hero Copy */}
        <div className="relative z-10 my-auto py-16 max-w-2xl">
          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="text-5xl sm:text-6xl lg:text-[78px] font-medium tracking-[-0.03em] text-white leading-[1.04]"
          >
            Where
            <br />
            Early Insight
            <br />
            Meets Support.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-6 text-sm sm:text-[15px] text-white/85 leading-relaxed max-w-md"
          >
            STRIDE empowers faculty to analyze attendance, exam marks, and
            assignment trends with transparent rule-based classification.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-7"
          >
            <Link
              href="/login"
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-md bg-white hover:bg-neutral-100 text-neutral-950 text-xs sm:text-sm font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition hover:-translate-y-0.5"
            >
              Launch Live Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>

        {/* Bottom Metadata Bar */}
        <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-4">
          <div className="flex items-center gap-8 sm:gap-12">
            <div>
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                <Grid2X2 className="w-3.5 h-3.5 text-white/75" />
                Transparent Rules
              </div>
              <p className="mt-0.5 text-[11px] text-white/65 pl-5">
                IF-THEN Engine
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
                <Plus className="w-3.5 h-3.5 text-white/75" />3 Role Portals
              </div>
              <p className="mt-0.5 text-[11px] text-white/65 pl-5">
                Faculty • Admin • Student
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-white/85 sm:text-right leading-relaxed max-w-xs">
            Explainable academic analytics designed to
            <br className="hidden sm:inline" /> support every student on time
          </p>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 2. FEATURES BENTO GRID (ARCHITECTURAL HAIRLINE REDESIGN)         */}
      {/* ================================================================ */}
      <section
        id="features"
        className="relative w-full bg-[#070505] py-24 sm:py-32 px-6 sm:px-10 lg:px-14 border-t border-white/[0.06] overflow-hidden"
      >
        {/* Subtle top crimson horizon glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[50vw] h-[1px] bg-gradient-to-r from-transparent via-[#FF4D2D]/60 to-transparent" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[55vw] h-[220px] bg-[#E5252A]/12 blur-[120px] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto">
          {/* Split Editorial Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-14">
            <div className="max-w-2xl">
              <h2 className="mt-4 text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-white leading-[1.08]">
                Built to catch risk early.
                <br />
                <span className="text-white/40">Designed to explain why.</span>
              </h2>
            </div>

            <p className="text-sm text-white/55 max-w-sm leading-relaxed lg:text-right">
              Every classification is backed by transparent rules, multi-test
              trend tracking, and actionable faculty mentoring workflows.
            </p>
          </div>

          {/* Seamless 1px Hairline Bento Container */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-white/[0.08] border border-white/[0.08] rounded-3xl overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
            {/* CELL 1: Explainable Rule Engine (7 cols) */}
            <div className="lg:col-span-7 group relative bg-[#0B0808] hover:bg-[#0F0B0A] p-8 sm:p-10 transition-colors flex flex-col justify-between">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-white/50">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF5E2B]" />
                    01 / Rule Engine
                  </span>
                  <h3 className="mt-3 text-2xl font-medium tracking-tight text-white">
                    Explainable IF-THEN Classification
                  </h3>
                  <p className="mt-2 text-sm text-white/55 max-w-md leading-relaxed">
                    No opaque black-box scores. Students are sorted into three
                    clear support tiers with plain-English reasoning attached to
                    every row.
                  </p>
                </div>
                <ArrowUpRight className="w-5 h-5 text-white/25 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition shrink-0" />
              </div>

              {/* Crisp Rule Logic Table */}
              <div className="mt-8 rounded-2xl bg-black/60 border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                    High Support
                  </span>
                  <span className="font-mono text-[11px] text-white/75">
                    Attendance &lt; 65% OR Marks &lt; 45%
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-amber-400">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    Moderate Support
                  </span>
                  <span className="font-mono text-[11px] text-white/75">
                    Attendance 65–75% OR Declining Trend
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Low Priority
                  </span>
                  <span className="font-mono text-[11px] text-white/75">
                    Attendance &gt; 75% AND Marks &gt; 60%
                  </span>
                </div>
              </div>
            </div>

            {/* CELL 2: CSV & Manual Ingestion (5 cols) */}
            <div className="lg:col-span-5 group relative bg-[#0B0808] hover:bg-[#0F0B0A] p-8 sm:p-10 transition-colors flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-white/50">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-white/70" />
                  02 / Data Ingestion
                </span>
                <h3 className="mt-3 text-2xl font-medium tracking-tight text-white">
                  Instant CSV &amp; Manual Entry
                </h3>
                <p className="mt-2 text-sm text-white/55 leading-relaxed">
                  Drop in anonymized class sheets or add single recordsevery
                  chart and priority badge recalculates on the fly.
                </p>
              </div>

              {/* Mini Terminal / CSV Schema Preview */}
              <div className="mt-8 rounded-2xl bg-black/60 border border-white/[0.07] p-4 font-mono text-[11px]">
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/[0.07] text-white/45">
                  <span>class_records.csv</span>
                  <span className="text-emerald-400">● 45 rows ready</span>
                </div>
                <div className="space-y-1.5 text-white/70">
                  <div className="flex justify-between text-white/40">
                    <span>ID</span>
                    <span>ATT%</span>
                    <span>MARKS</span>
                    <span>TIER</span>
                  </div>
                  <div className="flex justify-between">
                    <span>STU-104</span>
                    <span className="text-rose-400">58%</span>
                    <span className="text-rose-400">42%</span>
                    <span className="text-rose-400">HIGH</span>
                  </div>
                  <div className="flex justify-between">
                    <span>STU-119</span>
                    <span className="text-amber-300">71%</span>
                    <span className="text-amber-300">56%</span>
                    <span className="text-amber-300">MOD</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CELL 3: Declining Trend Detection (5 cols) */}
            <div className="lg:col-span-5 group relative bg-[#0B0808] hover:bg-[#0F0B0A] p-8 sm:p-10 transition-colors flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-white/50">
                  <TrendingDown className="w-3.5 h-3.5 text-[#FF5E2B]" />
                  03 / Early Warning
                </span>
                <h3 className="mt-3 text-2xl font-medium tracking-tight text-white">
                  Multi-Test Decline Alerts
                </h3>
                <p className="mt-2 text-sm text-white/55 leading-relaxed">
                  Catches students whose grades are slipping across consecutive
                  assessmentseven before they hit failing cutoffs.
                </p>
              </div>

              {/* Sleek SVG Sparkline Drop Preview */}
              <div className="mt-8 rounded-2xl bg-black/60 border border-white/[0.07] p-4">
                <div className="flex items-center justify-between text-[11px] mb-3">
                  <span className="text-white/50 font-mono">
                    STU-104 • 3-Test Trend
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 font-semibold">
                    -27% Drop
                  </span>
                </div>
                <svg
                  viewBox="0 0 260 64"
                  className="w-full h-14 overflow-visible"
                >
                  <defs>
                    <linearGradient id="dropFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="#FF4D2D"
                        stopOpacity="0.35"
                      />
                      <stop offset="100%" stopColor="#FF4D2D" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 10 12 L 130 30 L 250 54 L 250 64 L 10 64 Z"
                    fill="url(#dropFill)"
                  />
                  <path
                    d="M 10 12 L 130 30 L 250 54"
                    fill="none"
                    stroke="#FF4D2D"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="12" r="3.5" fill="#fff" />
                  <circle cx="130" cy="30" r="3.5" fill="#F59E0B" />
                  <circle cx="250" cy="54" r="4" fill="#FF4D2D" />
                </svg>
                <div className="flex justify-between text-[10px] font-mono text-white/45 mt-1">
                  <span>Test 1: 78%</span>
                  <span>Test 2: 64%</span>
                  <span className="text-rose-400">Test 3: 51%</span>
                </div>
              </div>
            </div>

            {/* CELL 4: 3 Role Portals + Ethics Guardrail (7 cols) */}
            <div
              id="guardrails"
              className="lg:col-span-7 group relative bg-gradient-to-br from-[#0F0A09] via-[#0B0808] to-[#140908] p-8 sm:p-10 flex flex-col justify-between"
            >
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-white/50">
                  <Layers className="w-3.5 h-3.5 text-white/70" />
                  04 / Unified ERP Workspace
                </span>
                <h3 className="mt-3 text-2xl font-medium tracking-tight text-white">
                  Dedicated Portals for Faculty, Admins &amp; Students
                </h3>
                <p className="mt-2 text-sm text-white/55 max-w-lg leading-relaxed">
                  Admins tune live classification sliders, faculty log mentoring
                  sessions and export CSV reports, and students view supportive
                  recovery plans.
                </p>

                {/* 3-Portal Pill Matrix */}
                <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                    <p className="text-xs font-semibold text-white">Faculty</p>
                    <p className="mt-1 text-[11px] text-white/50">
                      CSV upload, risk reasons &amp; mentoring logs
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                    <p className="text-xs font-semibold text-white">Admin</p>
                    <p className="mt-1 text-[11px] text-white/50">
                      Live rule sliders &amp; IF-THEN audit view
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                    <p className="text-xs font-semibold text-white">Student</p>
                    <p className="mt-1 text-[11px] text-white/50">
                      Progress bars, goals &amp; mentor notes
                    </p>
                  </div>
                </div>
              </div>

              {/* Guardrail Footer Bar */}
              <div className="mt-8 pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3"></div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 3. HOW IT WORKS                                                  */}
      {/* ================================================================ */}
      <section
        id="how-it-works"
        className="w-full py-24 px-6 sm:px-10 lg:px-14 border-t border-white/[0.06]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="max-w-xl">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-orange-300">
              Workflow
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-medium tracking-tight">
              From raw records to actionable mentoring in 3 steps.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl bg-[#110D0C] border border-white/10 p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#FF5E2B]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono text-white/35">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-white/60 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 4. CTA SECTION                                                   */}
      {/* ================================================================ */}
      <section className="w-full py-20 px-6 sm:px-10 lg:px-14">
        <div className="max-w-7xl mx-auto relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-r from-[#1A0B0A] via-[#2A0E0C] to-[#140908] p-10 sm:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="absolute -right-20 -bottom-20 w-72 h-72 rounded-full bg-[#FF4D2D]/20 blur-[90px] pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-tight">
              Ready to test the live rule engine?
            </h2>
            <p className="mt-3 text-sm text-white/70">
              Jump straight into the Faculty, Admin, or Student workspace with
              1-click demo accessno setup required.
            </p>
          </div>
          <Link
            href="/login"
            className="relative z-10 inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-white hover:bg-neutral-100 text-neutral-950 text-sm font-semibold transition shrink-0"
          >
            Open Live Demo
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 5. FOOTER                                                        */}
      {/* ================================================================ */}
      <footer className="w-full border-t border-white/[0.08] py-8 px-6 sm:px-10 lg:px-14">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <div className="flex items-center gap-2 text-white/80 font-medium">
            <span className="w-5 h-5 rounded bg-white text-black flex items-center justify-center font-black text-[10px]">
              M
            </span>
            STRIDE Edu
          </div>
          <p className="text-center">
            Decision-Support Tool Only • Anonymized Student Records • No
            Automated Penalties
          </p>
          <Link href="/login" className="hover:text-white transition">
            Portal Login →
          </Link>
        </div>
      </footer>
    </main>
  );
}
