"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import {
  Settings, Loader2, Save, Upload, Image,
} from "lucide-react";

interface SchoolSettings {
  id: string;
  school_name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  logo_url: string | null;
  academic_year: string;
}

export default function AdminSettings() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [form, setForm] = useState({
    school_name: "My School",
    tagline: "",
    address: "",
    phone: "",
    email: "",
    academic_year: new Date().getFullYear().toString(),
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from("school_settings").select("*").maybeSingle();
      if (data) {
        setSettings(data as SchoolSettings);
        setForm({
          school_name: data.school_name || "My School",
          tagline: data.tagline || "",
          address: data.address || "",
          phone: data.phone || "",
          email: data.email || "",
          academic_year: data.academic_year || new Date().getFullYear().toString(),
        });
        setLogoPreview(data.logo_url);
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const saveSettings = async () => {
    if (!form.school_name.trim()) { setError("School name is required"); return; }
    setSaving(true); setError("");

    const payload = {
      school_name: form.school_name.trim(),
      tagline: form.tagline.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      academic_year: form.academic_year.trim(),
      updated_at: new Date().toISOString(),
    };

    if (settings?.id) {
      const { error: err } = await supabase.from("school_settings").update(payload).eq("id", settings.id);
      if (err) { setError("Failed to save"); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from("school_settings").insert(payload);
      if (err) { setError("Failed to save"); setSaving(false); return; }
    }

    setSuccess("Settings saved successfully!");
    setTimeout(() => setSuccess(""), 3000);
    setSaving(false);
  };

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError("Logo must be under 2MB"); return; }
    if (!file.type.startsWith("image/")) { setError("Only image files allowed"); return; }

    setUploading(true); setError("");
    const ext = file.name.split(".").pop();
    const fileName = `school-logo.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("school-assets")
      .upload(fileName, file, { upsert: true });

    if (uploadErr) {
      // Bucket might not exist — create it via upsert or show error
      setError("Upload failed. Make sure 'school-assets' bucket exists in Supabase Storage.");
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("school-assets").getPublicUrl(fileName);
    const logoUrl = urlData?.publicUrl || null;

    if (logoUrl) {
      await supabase.from("school_settings").update({ logo_url: logoUrl }).eq("id", settings?.id || "");
      setLogoPreview(logoUrl);
      setSuccess("Logo uploaded!");
      setTimeout(() => setSuccess(""), 3000);
    }
    setUploading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-muted">
        <Navbar />
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">School Settings</h1>
          <p className="text-sm text-text-muted">Manage school information and configuration</p>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* School Logo */}
        <div className="card mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-text">School Logo</h2>
          <div className="flex items-center gap-6">
            <div className="flex h-24 w-24 items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface-muted overflow-hidden">
              {logoPreview ? (
                <img src={logoPreview} alt="School Logo" className="h-full w-full object-contain p-2" />
              ) : (
                <Image className="h-8 w-8 text-text-muted" />
              )}
            </div>
            <div>
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Logo"}
                <input type="file" accept="image/*" onChange={uploadLogo} className="hidden" disabled={uploading} />
              </label>
              <p className="mt-1.5 text-xs text-text-muted">PNG, JPG or WebP. Max 2MB.</p>
            </div>
          </div>
        </div>

        {/* School Information */}
        <div className="card mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-text">School Information</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">School Name</label>
                <input type="text" value={form.school_name}
                  onChange={(e) => setForm({ ...form, school_name: e.target.value })}
                  className="input-field" />
              </div>
              <div>
                <label className="label">Tagline</label>
                <input type="text" value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="input-field" placeholder="e.g. Excellence in Education" />
              </div>
            </div>
            <div>
              <label className="label">Address</label>
              <textarea value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field min-h-[60px] resize-y" rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Phone</label>
                <input type="text" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field" placeholder="+92-xxx-xxxxxxx" />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field" placeholder="school@example.com" />
              </div>
            </div>
          </div>
        </div>

        {/* Academic Year */}
        <div className="card mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-text">Academic Year</h2>
          <div className="max-w-xs">
            <label className="label">Current Academic Year</label>
            <input type="text" value={form.academic_year}
              onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
              className="input-field" placeholder="e.g. 2026" />
            <p className="mt-1 text-xs text-text-muted">Used for fee structures, invoices, and reports</p>
          </div>
        </div>

        {/* Admin Permissions Link */}
        <div className="card mb-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-text">Admin Permissions</h2>
          <p className="mb-3 text-sm text-text-muted">
            Control which sections admin users can access. Only Super Admin can manage permissions.
          </p>
          <a href="/admin/permissions" className="btn-primary inline-flex">
            <Settings className="h-4 w-4" /> Manage Permissions
          </a>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button onClick={saveSettings} disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Settings
          </button>
        </div>
      </main>
    </div>
  );
}
