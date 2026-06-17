"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  DollarSign,
  MessageSquare,
  TrendingUp,
} from "lucide-react";

const parentActions = [
  { label: "My Children", icon: Users, href: "/parent/children", color: "bg-blue-50 text-blue-700" },
  { label: "Fee Details", icon: DollarSign, href: "/parent/fees", color: "bg-emerald-50 text-emerald-700" },
  { label: "Messages", icon: MessageSquare, href: "/parent/messages", color: "bg-amber-50 text-amber-700" },
];

export default function ParentDashboard() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [stats, setStats] = useState({ children: 0, paid: 0, pending: 0, unread: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    const fetchStats = async () => {
      // Children count
      const { count: childCount } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("parent_id", profile.id);

      // Fee invoices for children
      const childrenRes = await supabase
        .from("students")
        .select("id")
        .eq("parent_id", profile.id);
      const childIds = childrenRes.data?.map((c) => c.id) || [];

      let paid = 0;
      let pending = 0;
      if (childIds.length > 0) {
        const { data: invoices } = await supabase
          .from("fee_invoices")
          .select("total_amount, is_paid")
          .in("student_id", childIds);
        invoices?.forEach((inv) => {
          if (inv.is_paid) paid += inv.total_amount;
          else pending += inv.total_amount;
        });
      }

      // Unread messages
      const { count: msgCount } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("receiver_id", profile.id)
        .eq("is_read", false);

      setStats({
        children: childCount || 0,
        paid,
        pending,
        unread: msgCount || 0,
      });
      setLoading(false);
    };
    fetchStats();
  }, [profile?.id]);

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text">Parent Dashboard</h1>
          <p className="text-sm text-text-muted">
            Welcome back, {profile?.name || "Parent"}
          </p>
        </div>

        {/* Stats */}
        <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Children", value: stats.children, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Fees Paid", value: `Rs. ${stats.paid.toLocaleString()}`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Pending Fees", value: `Rs. ${stats.pending.toLocaleString()}`, icon: TrendingUp, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Unread Messages", value: stats.unread, icon: MessageSquare, color: "text-purple-600", bg: "bg-purple-50" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card p-5">
                <div className={`mb-3 inline-flex rounded-lg p-2.5 ${stat.bg}`}>
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <p className="text-2xl font-bold text-text">{typeof stat.value === "number" ? stat.value : stat.value}</p>
                <p className="text-sm text-text-muted">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Quick Access */}
        <h2 className="mb-4 text-lg font-semibold text-text">Quick Access</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {parentActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className="card-hover flex items-center gap-4 p-5"
              >
                <div className={`rounded-lg p-3 ${action.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium text-text">{action.label}</p>
                  <p className="text-sm text-text-muted">View details</p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
