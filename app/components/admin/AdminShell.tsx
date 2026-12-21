"use client";

import React from "react";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  UserCog,
  BarChart3,
  Database,
  Activity,
  FileDown,
  Settings,
} from "lucide-react";
import DashboardShell, { NavItem } from "../dashboard/DashboardShell";
import { SessionUser } from "@/types";

const ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Manage Students", href: "/admin/students", icon: GraduationCap },
  { label: "Manage Faculty", href: "/admin/faculty", icon: Users },
  { label: "User Management", href: "/admin/users", icon: UserCog },
  { label: "Academic Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Dataset Management", href: "/admin/datasets", icon: Database },
  { label: "System Activity", href: "/admin/activity", icon: Activity },
  { label: "Reports", href: "/admin/reports", icon: FileDown },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell user={user} navItems={ADMIN_NAV}>
      {children}
    </DashboardShell>
  );
}
