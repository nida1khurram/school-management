"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import {
  Shield, Loader2, Save, Users, GraduationCap, DollarSign,
  Settings, UserCog, ToggleLeft, ToggleRight,
} from "lucide-react";
import Link from "next/link";

interface Permissions {
  show_users: boolean;
  show_students: boolean;
  show_teachers: boolean;
  show_fee_management: boolean;
  show_settings: boolean;
}

const PERMISSION_SECTIONS: { key: keyof Permissions; label: string; icon: any }[] = [
  { key: "show_users", label: "User Management", icon: Users },
  { key: "show_students", label: "Student Management", icon: GraduationCap },
  { key: "show_teachers", label: "Teacher Management", icon: UserCog },
  { key: "show_fee_management", label: "Fee Management", icon: DollarSign },
  { key: "show_settings", label: "Settings", icon: Settings },
];

export default function PermissionsPage() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [permissions, setPermissions] = useState<Permissions>({
    show_users: true, show_students: true, show_teachers: true,
    show_fee_management: true, show_settings: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    supabase.from("school_settings").select("admin_permissions").maybeSingle().then(({ data }) => {
      if (data?.admin_permissions) {
        setPermissions(data.admin_permissions as Permissions);
      }
      setLoading(false);
    });
  }, []);

  const togglePermission = (key: keyof Permissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const savePermissions = async () => {
    setSaving(true); setError("");
    const { error: err } = await supabase
      .from("school_settings")
      .update({ admin_permissions: permissions, updated_at: new Date().toISOString() })
      .eq("id", (await supabase.from("school_settings").select("id").maybeSingle()).data?.id || "");

    if (err) {
      setError("Failed to save permissions");
    } else {
      setSuccess("Permissions saved!");
      setTimeout(() => setSuccess(""), 3000);
    }
    setSaving(false);
  };

  if (!profile?.is_super_admin) {
    return (
      <div className="min-h-screen bg-surface-muted">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="card py-16 text-center">
            <Shield className="mx-auto mb-3 h-12 w-12 text-amber-500" />
            <h2 className="mb-2 text-lg font-semibold text-text">Access Restricted</h2>
            <p className="text-sm text-text-muted">Only Super Admin can manage permissions.</p>
            <Link href="/admin" className="btn-primary mt-4 inline-flex">
              Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-muted">
        <Navbar />
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </div>
    );
  }

  const enabledCount = Object.values(permissions).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">Admin Permissions</h1>
          <p className="text-sm text-text-muted">
            Super Admin • Control which sections admins can access ({enabledCount}/5 enabled)
          </p>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="space-y-3">
          {PERMISSION_SECTIONS.map((section) => {
            const Icon = section.icon;
            const enabled = permissions[section.key];
            return (
              <div key={section.key} className="card p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2.5 ${enabled ? "bg-primary/10" : "bg-surface-muted"}`}>
                      <Icon className={`h-5 w-5 ${enabled ? "text-primary" : "text-text-muted"}`} />
                    </div>
                    <div>
                      <p className={`font-medium ${enabled ? "text-text" : "text-text-muted"}`}>
                        {section.label}
                      </p>
                      <p className="text-xs text-text-muted">
                        {enabled ? "Visible to all admins" : "Hidden from non-super admins"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => togglePermission(section.key)}
                    className={`rounded-lg p-2 transition-colors ${
                      enabled
                        ? "text-primary hover:bg-primary/10"
                        : "text-text-muted hover:bg-surface-muted"
                    }`}
                  >
                    {enabled ? <ToggleRight className="h-6 w-6" /> : <ToggleLeft className="h-6 w-6" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Super Admin Info */}
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 text-amber-600" />
            <div>
              <p className="text-sm font-medium text-amber-800">Super Admin Access</p>
              <p className="text-xs text-amber-700">
                These settings only affect non-super admin accounts. You always have full access.
                Changes are applied on next page load.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={savePermissions} disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Permissions
          </button>
        </div>
      </main>
    </div>
  );
}
