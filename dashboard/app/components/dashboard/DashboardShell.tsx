"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X,
} from "lucide-react";
import { SessionUser, UserRole } from "@/types";
import { DashboardThemeProvider, useDashboardTheme } from "./ThemeContext";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string | number;
}

const ROLE_META: Record<
  UserRole,
  { label: string; pillDark: string; pillLight: string; homeHref: string }
> = {
  student: {
    label: "Student Portal",
    pillDark: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    pillLight: "bg-emerald-50 text-emerald-700 border-emerald-200",
    homeHref: "/student/dashboard",
  },
  faculty: {
    label: "Faculty Portal",
    pillDark: "bg-[#E5252A]/15 text-[#ff7066] border-[#E5252A]/35",
    pillLight: "bg-rose-50 text-rose-700 border-rose-200",
    homeHref: "/faculty/dashboard",
  },
  admin: {
    label: "Admin Portal",
    pillDark: "bg-indigo-500/15 text-indigo-300 border-indigo-500/35",
    pillLight: "bg-indigo-50 text-indigo-700 border-indigo-200",
    homeHref: "/admin/dashboard",
  },
};

function ShellInner({
  user,
  navItems,
  notificationHref,
  children,
}: {
  user: SessionUser;
  navItems: NavItem[];
  notificationHref?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isDark, toggleTheme, t } = useDashboardTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const meta = ROLE_META[user.role];
  const currentItem = navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      try {
        if (auth) await signOut(auth);
      } catch {
        // Ignore if not signed into Firebase client
      }
      localStorage.removeItem("melonpulse_role");
      localStorage.removeItem("melonpulse_demo");
      localStorage.removeItem("melonpulse_user");
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const renderNavLinks = (mobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => mobile && setMobileOpen(false)}
            title={!mobile && collapsed ? item.label : undefined}
            className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
              active ? t.activeNav : t.idleNav
            } ${!mobile && collapsed ? "justify-center px-0" : ""}`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                active ? (isDark ? "text-[#FF5E2B]" : "text-white") : ""
              }`}
            />
            {(mobile || !collapsed) && (
              <>
                <span className="truncate flex-1">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#E5252A]/20 text-[#ff7066]">
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={`min-h-screen w-full flex overflow-x-hidden ${t.pageBg}`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 border-r transition-all duration-300 ${
          t.sidebarBg
        } ${collapsed ? "w-[76px]" : "w-64"}`}
      >
        <div
          className={`flex items-center border-b shrink-0 ${t.border} ${
            collapsed
              ? "flex-col gap-2 py-3.5 px-2 justify-center"
              : "h-16 px-4 justify-between"
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_0_18px_rgba(229,37,42,0.35)]">
              S
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className={`text-sm font-bold tracking-tight truncate ${t.heading}`}>
                  STRIDE
                </p>
                <p className={`text-[10px] truncate ${t.subtleText}`}>
                  Academic Intelligence
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={`p-1.5 rounded-lg border cursor-pointer transition ${t.btnGhost}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="px-4 pt-4 pb-1">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                isDark ? meta.pillDark : meta.pillLight
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {meta.label}
            </span>
          </div>
        )}

        {renderNavLinks(false)}

        <div className={`p-3 border-t space-y-1.5 ${t.border}`}>
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition ${
              t.idleNav
            } ${collapsed ? "justify-center px-0" : ""}`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
            )}
            {!collapsed && <span>{isDark ? "Light Mode" : "Dark Mode"}</span>}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition text-rose-400 hover:bg-rose-500/10 ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{loggingOut ? "Signing out..." : "Logout"}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className={`relative z-10 w-72 max-w-[85vw] h-full flex flex-col border-r shadow-2xl ${t.sidebarBg}`}
          >
            <div className={`h-16 px-4 flex items-center justify-between border-b ${t.border}`}>
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs">
                  S
                </div>
                <span className={`text-sm font-bold ${t.heading}`}>STRIDE</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className={`p-1.5 rounded-lg border ${t.btnGhost}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 pt-3">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isDark ? meta.pillDark : meta.pillLight
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {meta.label}
              </span>
            </div>
            {renderNavLinks(true)}
            <div className={`p-3 border-t space-y-1.5 ${t.border}`}>
              <button
                type="button"
                onClick={toggleTheme}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium ${t.idleNav}`}
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
                {isDark ? "Light Mode" : "Dark Mode"}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-300 ${
          collapsed ? "lg:pl-[76px]" : "lg:pl-64"
        }`}
      >
        {/* Topbar */}
        <header
          className={`sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b flex items-center justify-between gap-4 ${t.topbarBg}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`lg:hidden p-2 rounded-lg border cursor-pointer ${t.btnGhost}`}
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <Link
                href={meta.homeHref}
                className={`hidden sm:inline truncate hover:underline ${t.mutedText}`}
              >
                {meta.label}
              </Link>
              <ChevronRight className={`hidden sm:inline w-3.5 h-3.5 shrink-0 ${t.subtleText}`} />
              <span className={`font-semibold truncate ${t.heading}`}>
                {currentItem?.label || "Dashboard"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user.mode === "demo" && (
              <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Demo Mode
              </span>
            )}

            {notificationHref && (
              <Link
                href={notificationHref}
                className={`p-2 rounded-lg border transition ${t.btnGhost}`}
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className={`hidden sm:flex p-2 rounded-lg border cursor-pointer transition ${t.btnGhost}`}
              title="Toggle dark/light theme"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            <div
              className={`flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-xl border ${t.subCardBg}`}
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#E5252A] to-[#FF7A59] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight min-w-0">
                <p className={`text-xs font-semibold truncate max-w-[140px] ${t.heading}`}>
                  {user.name}
                </p>
                <p className={`text-[10px] capitalize ${t.mutedText}`}>
                  {user.studentId ? `${user.studentId} • Student` : user.role}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 w-full max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardShell({
  user,
  navItems,
  notificationHref,
  children,
}: {
  user: SessionUser;
  navItems: NavItem[];
  notificationHref?: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardThemeProvider>
      <ShellInner
        user={user}
        navItems={navItems}
        notificationHref={notificationHref}
      >
        {children}
      </ShellInner>
    </DashboardThemeProvider>
  );
}
