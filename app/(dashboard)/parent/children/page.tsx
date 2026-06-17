"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Users, Link2, Copy, Check, Loader2,
  GraduationCap, Hash, Calendar, X,
} from "lucide-react";

interface ChildInfo {
  id: string;
  roll_number: string | null;
  link_code: string | null;
  date_of_birth: string | null;
  gender: string | null;
  is_active: boolean;
  profiles: { name: string; email: string } | null;
  classes: { name: string; grade: string; section: string } | null;
}

export default function ParentChildren() {
  const supabase = createClient();
  const { profile, user } = useAuth();
  const [children, setChildren] = useState<ChildInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Link child state
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkCode, setLinkCode] = useState("");
  const [linking, setLinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchChildren = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    const { data } = await supabase
      .from("students")
      .select("id, roll_number, link_code, date_of_birth, gender, is_active, profiles!inner(name, email), classes(name, grade, section)")
      .eq("parent_id", profile.id)
      .order("created_at", { ascending: false });
    if (data) setChildren(data as unknown as ChildInfo[]);
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => { fetchChildren(); }, [fetchChildren]);

  const linkChild = async () => {
    if (!linkCode.trim()) { setError("Please enter a link code"); return; }
    if (!profile?.id) { setError("Not logged in"); return; }
    setLinking(true); setError("");

    // Find student with matching link_code AND no parent assigned
    const { data: student, error: findErr } = await supabase
      .from("students")
      .select("id, parent_id")
      .eq("link_code", linkCode.trim())
      .is("parent_id", null)
      .maybeSingle();

    if (findErr || !student) {
      setError("Invalid or already assigned link code");
      setLinking(false);
      return;
    }

    // Link student to this parent
    const { error: updateErr } = await supabase
      .from("students")
      .update({ parent_id: profile.id })
      .eq("id", student.id);

    if (updateErr) {
      setError("Failed to link child");
    } else {
      setSuccess("Child linked successfully!");
      setShowLinkModal(false);
      setLinkCode("");
      fetchChildren();
      setTimeout(() => setSuccess(""), 3000);
    }
    setLinking(false);
  };

  const copyLinkCode = async (code: string, id: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">My Children</h1>
            <p className="text-sm text-text-muted">View and manage your linked children</p>
          </div>
          <button onClick={() => { setError(""); setLinkCode(""); setShowLinkModal(true); }} className="btn-primary">
            <Link2 className="h-4 w-4" /> Link Child
          </button>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : children.length === 0 ? (
          <div className="card py-16 text-center">
            <Users className="mx-auto mb-3 h-12 w-12 text-text-muted" />
            <h3 className="mb-1 text-lg font-semibold text-text">No Children Linked</h3>
            <p className="mb-4 text-sm text-text-muted">
              Ask the school admin for your child's link code, then click "Link Child" above.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {children.map((child) => (
              <div key={child.id} className="card p-5">
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <GraduationCap className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-text">{child.profiles?.name || "Unknown"}</h3>
                      <p className="text-sm text-text-muted">{child.classes?.name || "No class"}</p>
                    </div>
                  </div>
                  <span className={child.is_active ? "badge-success" : "badge-danger"}>
                    {child.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="mb-4 grid grid-cols-2 gap-3 rounded-lg bg-surface-muted p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-text-muted" />
                    <span className="text-text-muted">Roll:</span>
                    <span className="font-medium text-text">{child.roll_number || "-"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-text-muted" />
                    <span className="text-text-muted">DOB:</span>
                    <span className="font-medium text-text">
                      {child.date_of_birth ? new Date(child.date_of_birth).toLocaleDateString() : "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-text-muted" />
                    <span className="text-text-muted">Gender:</span>
                    <span className="font-medium text-text capitalize">{child.gender || "-"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-text-muted" />
                    <span className="text-text-muted">Class:</span>
                    <span className="font-medium text-text">
                      {child.classes ? `${child.classes.grade} ${child.classes.section}` : "-"}
                    </span>
                  </div>
                </div>

                {child.link_code && (
                  <button
                    onClick={() => copyLinkCode(child.link_code!, child.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border py-2 text-sm text-text-muted transition-colors hover:border-primary hover:text-primary"
                  >
                    {copiedId === child.id ? (
                      <><Check className="h-4 w-4" /> Copied!</>
                    ) : (
                      <><Copy className="h-4 w-4" /> Copy Link Code: {child.link_code}</>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Link Child Modal */}
        {showLinkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="card w-full max-w-sm p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-text">Link Your Child</h2>
                <button onClick={() => setShowLinkModal(false)} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mb-4 text-sm text-text-muted">
                Enter the link code provided by the school admin to link your child to your account.
              </p>
              <div className="space-y-4">
                <div>
                  <label className="label">Link Code</label>
                  <input
                    type="text"
                    value={linkCode}
                    onChange={(e) => setLinkCode(e.target.value)}
                    className="input-field text-center text-lg font-mono tracking-widest"
                    placeholder="Enter code"
                    autoFocus
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowLinkModal(false)} className="btn-secondary">Cancel</button>
                <button onClick={linkChild} disabled={linking || !linkCode.trim()} className="btn-primary">
                  {linking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                  Link Child
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
