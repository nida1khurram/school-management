"use client";

import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Search, Users, Shield, X, Loader2, UserPlus, ToggleLeft, ToggleRight,
  UserCog, Settings,
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  is_super_admin: boolean;
  is_active: boolean;
  created_at: string;
}

interface PermissionSettings {
  show_users: boolean;
  show_students: boolean;
  show_teachers: boolean;
  show_fee_management: boolean;
  show_settings: boolean;
}



const roleColors: Record<string, string> = {
  admin: "badge-danger",
  teacher: "badge-info",
  student: "badge-warning",
  parent: "badge-success",
};

export default function UserManagement() {
  const supabase = createClient();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [permissions, setPermissions] = useState<PermissionSettings>({
    show_users: true, show_students: true, show_teachers: true,
    show_fee_management: true, show_settings: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form state for new user
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formRole, setFormRole] = useState("parent");
  const [formPassword, setFormPassword] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    if (roleFilter) query = query.eq("role", roleFilter);
    const { data } = await query;
    if (data) setUsers(data as UserProfile[]);
    setLoading(false);
  }, [search, roleFilter]);

  const fetchPermissions = useCallback(async () => {
    const { data } = await supabase.from("school_settings").select("admin_permissions").limit(1).single();
    if (data?.admin_permissions) setPermissions(data.admin_permissions as PermissionSettings);
  }, []);

  useEffect(() => { fetchUsers(); fetchPermissions(); }, []);

  const toggleActive = async (user: UserProfile) => {
    const { error } = await supabase.from("profiles")
      .update({ is_active: !user.is_active }).eq("id", user.id);
    if (!error) setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_active: !u.is_active } : u));
  };

  const toggleSuperAdmin = async (user: UserProfile) => {
    const newVal = !user.is_super_admin;
    // Don't remove last super admin
    if (!newVal) {
      const { count } = await supabase.from("profiles")
        .select("*", { count: "exact", head: true }).eq("is_super_admin", true);
      if (count && count <= 1) { setError("Cannot remove last super admin"); return; }
    }
    const { error } = await supabase.from("profiles")
      .update({ is_super_admin: newVal }).eq("id", user.id);
    if (!error) setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_super_admin: newVal } : u));
  };

  const savePermissions = async () => {
    setSaving(true); setError(""); setSuccess("");
    const { error } = await supabase.from("school_settings")
      .update({ admin_permissions: permissions }).eq("id", 1);
    if (error) setError(error.message);
    else { setSuccess("Permissions saved!"); setTimeout(() => setSuccess(""), 2000); }
    setSaving(false);
  };

  const handleCreate = async () => {
    if (!formName.trim()) { setError("Name is required"); return; }
    setSaving(true); setError("");
    try {
      const email = formEmail || `user${Date.now()}@school.com`;
      const { data: a, error: ae } = await supabase.auth.signUp({
        email, password: formPassword || "password123",
        options: { data: { name: formName, role: formRole, phone: formPhone } },
      });
      if (ae || !a?.user) throw new Error(ae?.message || "Failed");
      // Update profile with phone
      if (formPhone) {
        await supabase.from("profiles").update({ phone: formPhone }).eq("id", a.user.id);
      }
      setShowModal(false); fetchUsers();
      setSuccess(`User ${formName} created!`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) { setError(err.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">User Management</h1>
            <p className="text-sm text-text-muted">{users.length} total users</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowPermissions(true)} className="btn-secondary">
              <Settings className="h-4 w-4" /> Permissions
            </button>
            <button onClick={() => { setFormName(""); setFormEmail(""); setFormPhone(""); setFormRole("parent"); setFormPassword(""); setError(""); setShowModal(true); }} className="btn-primary">
              <UserPlus className="h-4 w-4" /> Add User
            </button>
          </div>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Filters */}
        <div className="card mb-6 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input type="text" placeholder="Search by name or email..." value={search}
                onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" />
            </div>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
              className="input-field min-w-[150px]">
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
              <option value="parent">Parent</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-text-muted" />
              <p className="text-text-muted">No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-muted">
                    <th className="px-4 py-3 font-medium text-text-muted">Name</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Email</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Role</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Status</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Super Admin</th>
                    <th className="px-4 py-3 font-medium text-text-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-border transition-colors hover:bg-surface-muted/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light">
                            <UserCog className={`h-4 w-4 ${user.role === "admin" ? "text-red-500" : user.role === "teacher" ? "text-blue-500" : user.role === "student" ? "text-amber-500" : "text-emerald-500"}`} />
                          </div>
                          <div>
                            <div className="font-medium text-text">{user.name}</div>
                            {user.phone && <div className="text-xs text-text-muted">{user.phone}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-text">{user.email || "-"}</td>
                      <td className="px-4 py-3">
                        <span className={roleColors[user.role] || "badge-info"}>{user.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={user.is_active ? "badge-success" : "badge-danger"}>
                          {user.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {user.role === "admin" ? (
                          <span className={user.is_super_admin ? "badge-warning" : "badge-info"}>
                            {user.is_super_admin ? "Yes" : "No"}
                          </span>
                        ) : <span className="text-text-muted">-</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => toggleActive(user)}
                            className={`rounded-lg p-1.5 transition-colors hover:bg-surface-muted ${user.is_active ? "text-amber-600" : "text-secondary"}`}
                            title={user.is_active ? "Deactivate" : "Activate"}>
                            {user.is_active ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                          </button>
                          {user.role === "admin" && (
                            <button onClick={() => toggleSuperAdmin(user)}
                              className={`rounded-lg p-1.5 transition-colors hover:bg-surface-muted ${user.is_super_admin ? "text-amber-600" : "text-text-muted"}`}
                              title={user.is_super_admin ? "Remove super admin" : "Make super admin"}>
                              <Shield className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create User Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-md p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">Create New User</h2>
                <button onClick={() => setShowModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4">
                <div><label className="label">Full Name *</label><input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} className="input-field" placeholder="User name" /></div>
                <div><label className="label">Email</label><input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="input-field" placeholder="user@school.com" /></div>
                <div><label className="label">Phone</label><input type="text" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="input-field" placeholder="03XX-XXXXXXX" /></div>
                <div><label className="label">Role</label><select value={formRole} onChange={(e) => setFormRole(e.target.value)} className="input-field">
                  <option value="parent">Parent</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                  <option value="student">Student</option>
                </select></div>
                <div><label className="label">Password</label><input type="password" value={formPassword} onChange={(e) => setFormPassword(e.target.value)} className="input-field" placeholder="Default: password123" /></div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={handleCreate} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Create User
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Permissions Modal */}
        {showPermissions && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-md p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">Admin Permissions</h2>
                <button onClick={() => setShowPermissions(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted"><X className="h-5 w-5" /></button>
              </div>
              <p className="mb-4 text-sm text-text-muted">Toggle which sections each admin can access</p>
              <div className="space-y-3">
                {Object.entries(permissions).map(([key, val]) => (
                  <label key={key} className="flex cursor-pointer items-center justify-between rounded-lg border border-border p-3 hover:bg-surface-muted">
                    <span className="text-sm font-medium text-text">{key.replace("show_", "").replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}</span>
                    <input type="checkbox" checked={val} onChange={() => setPermissions((p) => ({ ...p, [key]: !p[key as keyof PermissionSettings] }))}
                      className="h-4 w-4 rounded border-border text-primary" />
                  </label>
                ))}
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowPermissions(false)} className="btn-secondary">Close</button>
                <button onClick={savePermissions} disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save Permissions
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
