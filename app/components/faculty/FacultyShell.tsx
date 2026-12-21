"use client";

import React from "react";
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  UserPlus,
  BarChart3,
  ShieldAlert,
  BookOpen,
  HeartHandshake,
  FileDown,
  UserCircle,
} from "lucide-react";
import DashboardShell, { NavItem } from "../dashboard/DashboardShell";
import { SessionUser } from "@/types";

const FACULTY_NAV: NavItem[] = [
  { label: "Overview", href: "/faculty/dashboard", icon: LayoutDashboard },
  { label: "Student Records", href: "/faculty/students", icon: Users },
  { label: "Upload Student Data", href: "/faculty/upload", icon: UploadCloud },
  { label: "Add Student Manually", href: "/faculty/add", icon: UserPlus },
  { label: "Academic Analysis", href: "/faculty/analytics", icon: BarChart3 },
  { label: "Support Priority Analysis", href: "/faculty/priority", icon: ShieldAlert },
  { label: "Subject-wise Performance", href: "/faculty/subjects", icon: BookOpen },
  { label: "Mentoring Records", href: "/faculty/mentoring", icon: HeartHandshake },
  { label: "Reports & Downloads", href: "/faculty/reports", icon: FileDown },
  { label: "Profile", href: "/faculty/profile", icon: UserCircle },
];

export default function FacultyShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell user={user} navItems={FACULTY_NAV}>
      {children}
    </DashboardShell>
  );
}
