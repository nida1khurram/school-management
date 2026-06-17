"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Hash,
  Droplets,
  Camera,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  Save,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

interface StudentData {
  id: string;
  roll_number: string | null;
  admission_number: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  classes: { name: string; grade: string; section: string } | null;
}

export default function StudentProfile() {
  const supabase = createClient();
  const { profile, user, refreshProfile } = useAuth();
  const router = useRouter();

  const [studentData, setStudentData] = useState<StudentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Form fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");

  // Password change
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user?.id) return;
    const fetchData = async () => {
      const { data: student } = await supabase
        .from("students")
        .select("id, roll_number, admission_number, date_of_birth, gender, blood_group, classes(name, grade, section)")
        .eq("user_id", user.id)
        .maybeSingle();
      if (student) {
        setStudentData(student as unknown as StudentData);
        setGender(student.gender || "");
        setDateOfBirth(student.date_of_birth || "");
        setBloodGroup(student.blood_group || "");
      }
      if (profile) {
        setName(profile.name || "");
        setPhone(profile.phone || "");
        // Fetch address from profiles (it exists in schema)
        const { data: fullProfile } = await supabase
          .from("profiles")
          .select("address")
          .eq("id", user.id)
          .single();
        if (fullProfile?.address) setAddress(fullProfile.address);
      }
      setLoading(false);
    };
    fetchData();
  }, [user?.id, profile?.name, profile?.phone]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be under 2MB");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const ext = file.name.split(".").pop();
      const fileName = `profile_${user.id}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("school-assets")
        .upload(`profiles/${fileName}`, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("school-assets")
        .getPublicUrl(`profiles/${fileName}`);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ profile_image: urlData.publicUrl })
        .eq("id", user.id);
      if (updateError) throw updateError;

      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err: any) {
      setError(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    setError("");

    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          name: name.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
        })
        .eq("id", user.id);
      if (profileError) throw profileError;

      if (studentData) {
        const { error: studentError } = await supabase
          .from("students")
          .update({
            gender: gender || null,
            date_of_birth: dateOfBirth || null,
            blood_group: bloodGroup || null,
          })
          .eq("id", studentData.id);
        if (studentError) throw studentError;
      }

      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (!currentPassword) {
      setPasswordError("Please enter your current password");
      return;
    }

    setPasswordSaving(true);
    try {
      // First verify current password by attempting to sign in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword,
      });
      if (signInError) {
        setPasswordError("Current password is incorrect");
        setPasswordSaving(false);
        return;
      }

      // Then update to new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;

      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message || "Failed to change password");
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-muted">
        <Navbar />
        <main className="mx-auto flex max-w-3xl items-center justify-center px-4 py-24">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/student"
            className="mb-4 inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-text">My Profile</h1>
          <p className="text-sm text-text-muted">Manage your personal information</p>
        </div>

        {/* Success / Error Messages */}
        {saved && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle className="h-4 w-4" />
            Profile updated successfully!
          </div>
        )}
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        {/* Profile Photo Card */}
        <div className="card mb-6 p-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary/10">
                {profile?.profile_image ? (
                  <img
                    src={profile.profile_image}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-primary" />
                )}
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-primary text-white shadow-sm transition-colors hover:bg-primary-dark"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-lg font-semibold text-text">{profile?.name}</h2>
              <p className="text-sm text-text-muted">
                {studentData?.classes
                  ? `Class ${studentData.classes.name} (${studentData.classes.section})`
                  : "Student"}
                {studentData?.roll_number && ` • Roll #${studentData.roll_number}`}
              </p>
              <p className="text-xs text-text-muted">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="card mb-6 p-6">
          <h3 className="mb-4 text-lg font-semibold text-text">Personal Information</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field pl-10"
                  placeholder="Your full name"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="email"
                    value={user?.email || ""}
                    className="input-field pl-10 opacity-60"
                    disabled
                  />
                </div>
                <p className="mt-1 text-xs text-text-muted">Email cannot be changed</p>
              </div>
              <div>
                <label className="label">Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-field pl-10"
                    placeholder="+92 300 1234567"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="label">Address</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-text-muted" />
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field pl-10 min-h-[80px] resize-y"
                  placeholder="Your address"
                  rows={2}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Student Details */}
        {studentData && (
          <div className="card mb-6 p-6">
            <h3 className="mb-4 text-lg font-semibold text-text">Student Details</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Roll Number</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    value={studentData.roll_number || "—"}
                    className="input-field pl-10 opacity-60"
                    disabled
                  />
                </div>
              </div>
              <div>
                <label className="label">Admission Number</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    value={studentData.admission_number || "—"}
                    className="input-field pl-10 opacity-60"
                    disabled
                  />
                </div>
              </div>
              <div>
                <label className="label">Date of Birth</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>
              <div>
                <label className="label">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="label">Blood Group</label>
                <div className="relative">
                  <Droplets className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="input-field pl-10"
                  >
                    <option value="">Select</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Class</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    value={studentData.classes ? `${studentData.classes.name} (${studentData.classes.section})` : "—"}
                    className="input-field pl-10 opacity-60"
                    disabled
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Save Button */}
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={handleSaveProfile}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Changes
          </button>
        </div>

        {/* Change Password */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-text">Password</h3>
              <p className="text-sm text-text-muted">
                Update your account password
              </p>
            </div>
            <button
              onClick={() => setShowPasswordForm(!showPasswordForm)}
              className="btn-secondary text-sm"
            >
              {showPasswordForm ? "Cancel" : "Change Password"}
            </button>
          </div>

          {passwordSuccess && (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
              <CheckCircle className="h-4 w-4" />
              Password updated successfully!
            </div>
          )}

          {showPasswordForm && (
            <div className="mt-4 space-y-4 border-t border-border pt-4">
              {passwordError && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4" />
                  {passwordError}
                </div>
              )}
              <div>
                <label className="label">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input-field"
                  placeholder="Enter current password"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="relative">
                  <label className="label">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-field pl-10 pr-10"
                      placeholder="Min 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="label">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input-field"
                    placeholder="Re-enter new password"
                  />
                </div>
              </div>
              <button
                onClick={handleChangePassword}
                disabled={passwordSaving}
                className="btn-primary inline-flex items-center gap-2"
              >
                {passwordSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Update Password
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
