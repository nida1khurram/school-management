"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  HeartHandshake,
  DollarSign,
  BookOpen,
  Settings,
  FileText,
  UserCog,
  TrendingUp,
} from "lucide-react";

const quickActions = [
  { label: "Manage Students", icon: Users, href: "/admin/students", color: "bg-blue-50 text-blue-700" },
  { label: "Manage Teachers", icon: GraduationCap, href: "/admin/teachers", color: "bg-emerald-50 text-emerald-700" },
  { label: "Fee Management", icon: DollarSign, href: "/admin/fees", color: "bg-amber-50 text-amber-700" },
  { label: "Settings", icon: Settings, href: "/admin/settings", color: "bg-gray-50 text-gray-700" },
  { label: "Reports", icon: FileText, href: "/admin/reports", color: "bg-purple-50 text-purple-700" },
  { label: "Permissions", icon: UserCog, href: "/admin/permissions", color: "bg-rose-50 text-rose-700" },
  { label: "Analytics", icon: TrendingUp, href: "/admin/analytics", color: "bg-indigo-50 text-indigo-700" },
];

export default function AdminDashboard() {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text">Admin Dashboard</h1>
          <p className="text-sm text-text-muted">
            Welcome back, {profile?.name || "Admin"}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Students", value: "—", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Total Teachers", value: "—", icon: GraduationCap, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Total Parents", value: "—", icon: HeartHandshake, color: "text-purple-600", bg: "bg-purple-50" },
            { label: "Fee Collected", value: "—", icon: TrendingUp, color: "text-amber-600", bg: "bg-amber-50" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                    <Icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
                <p className="text-2xl font-bold text-text">{stat.value}</p>
                <p className="text-sm text-text-muted">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-text">Quick Actions</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="card-hover flex items-center gap-4 p-5"
                >
                  <div className={`rounded-lg p-2.5 ${action.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-medium text-text">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Activity Placeholder */}
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-text">Recent Activity</h2>
          <div className="rounded-lg bg-surface-muted p-8 text-center">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-text-muted" />
            <p className="text-sm text-text-muted">No recent activity to show</p>
          </div>
        </div>
      </main>
    </div>
  );
}
