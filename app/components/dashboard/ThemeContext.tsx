"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";

export interface ThemeTokens {
  isDark: boolean;
  pageBg: string;
  sidebarBg: string;
  topbarBg: string;
  cardBg: string;
  subCardBg: string;
  border: string;
  activeNav: string;
  idleNav: string;
  inputBg: string;
  btnGhost: string;
  heading: string;
  bodyText: string;
  mutedText: string;
  subtleText: string;
  tableHeader: string;
  tableHover: string;
  divider: string;
  barTrack: string;
  chartGrid: string;
  chartAxis: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
}

interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  t: ThemeTokens;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_STORAGE_KEY = "stride_theme";
const THEME_EVENT = "stride:theme-change";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getThemeSnapshot(): boolean {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) !== "light";
  } catch {
    return true;
  }
}

function getServerThemeSnapshot(): boolean {
  return true;
}

function makeTokens(isDark: boolean): ThemeTokens {
  return {
    isDark,
    pageBg: isDark
      ? "bg-[#09090B] text-white"
      : "bg-[#F4F6FA] text-slate-900",
    sidebarBg: isDark
      ? "bg-[#0D0D10] border-white/[0.08]"
      : "bg-white border-slate-200/90",
    topbarBg: isDark
      ? "bg-[#09090B]/85 border-white/[0.08] backdrop-blur-xl"
      : "bg-white/85 border-slate-200/90 backdrop-blur-xl",
    cardBg: isDark
      ? "bg-[#111115] border-white/[0.08]"
      : "bg-white border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04)]",
    subCardBg: isDark
      ? "bg-[#0A0A0D] border-white/[0.07]"
      : "bg-slate-50 border-slate-200/80",
    border: isDark ? "border-white/[0.08]" : "border-slate-200/90",
    activeNav: isDark
      ? "bg-white/[0.07] text-white border border-white/[0.10]"
      : "bg-slate-900 text-white border border-slate-900 shadow-xs",
    idleNav: isDark
      ? "text-neutral-400 hover:text-white hover:bg-white/[0.04] border border-transparent"
      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent",
    inputBg: isDark
      ? "bg-[#0B0B0E] border-white/[0.10] text-white placeholder:text-neutral-500 focus:border-[#E5252A]"
      : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-slate-900",
    btnGhost: isDark
      ? "bg-[#16161B] hover:bg-[#1E1E25] border-white/[0.10] text-neutral-200"
      : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700",
    heading: isDark ? "text-white" : "text-slate-900",
    bodyText: isDark ? "text-neutral-200" : "text-slate-700",
    mutedText: isDark ? "text-neutral-400" : "text-slate-500",
    subtleText: isDark ? "text-neutral-500" : "text-slate-400",
    tableHeader: isDark
      ? "bg-white/[0.03] text-neutral-400 border-white/[0.07]"
      : "bg-slate-50 text-slate-500 border-slate-200",
    tableHover: isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50/90",
    divider: isDark ? "divide-white/[0.06]" : "divide-slate-200/80",
    barTrack: isDark ? "bg-white/[0.08]" : "bg-slate-200/80",
    chartGrid: isDark ? "#26262C" : "#E2E8F0",
    chartAxis: isDark ? "#8E8E98" : "#64748B",
    tooltipBg: isDark ? "#15151A" : "#FFFFFF",
    tooltipBorder: isDark ? "rgba(255,255,255,0.12)" : "#E2E8F0",
    tooltipText: isDark ? "#F4F4F5" : "#0F172A",
  };
}

export function DashboardThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  const toggleTheme = () => {
    try {
      const next = !getThemeSnapshot();
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // ignore storage errors
    }
  };

  const t = makeTokens(isDark);

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, t }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useDashboardTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      isDark: true,
      toggleTheme: () => {},
      t: makeTokens(true),
    };
  }
  return ctx;
}
