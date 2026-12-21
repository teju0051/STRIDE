"use client";

import React from "react";
import {
  LayoutDashboard,
  TrendingUp,
  CalendarCheck,
  Award,
  ClipboardList,
  ShieldCheck,
  Bell,
  UserCircle,
} from "lucide-react";
import DashboardShell, { NavItem } from "../dashboard/DashboardShell";
import { SessionUser } from "@/types";

const STUDENT_NAV: NavItem[] = [
  { label: "Overview", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Academic Performance", href: "/student/performance", icon: TrendingUp },
  { label: "Attendance", href: "/student/attendance", icon: CalendarCheck },
  { label: "Examination Results", href: "/student/results", icon: Award },
  { label: "Assignments", href: "/student/assignments", icon: ClipboardList },
  { label: "My Support Status", href: "/student/support", icon: ShieldCheck },
  { label: "Notifications", href: "/student/notifications", icon: Bell },
  { label: "My Profile", href: "/student/profile", icon: UserCircle },
];

export default function StudentShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      user={user}
      navItems={STUDENT_NAV}
      notificationHref="/student/notifications"
    >
      {children}
    </DashboardShell>
  );
}
