"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useToast } from "@/components/ui/Toast";

export default function DoctorProfilePage() {
  const { data: session, update: updateSession } = useSession();
  const showToast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    qualification: "",
    experience: "",
    specialization: "",
    clinicName: "",
    clinicAddress: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    try {
      const res = await fetch("/api/users/profile");
      if (res.ok) {
        const data = await res.json();
        setProfile({
          fullName: data.fullName || "",
          email: data.email || "",
          phone: data.phone || "",
          qualification: data.qualification || "",
          experience: data.experience || "",
          specialization: data.specialization || "",
          clinicName: data.clinicName || "",
          clinicAddress: data.clinicAddress || "",
        });
      } else {
        showToast("Failed to load profile", "error");
      }
    } catch (err) {
      console.error("Fetch profile error:", err);
      showToast("Error loading profile", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!profile.fullName) {
      showToast("Full Name is required", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/users/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.fullName,
          phone: profile.phone,
          qualification: profile.qualification,
          experience: profile.experience ? parseInt(profile.experience) : null,
          specialization: profile.specialization,
          clinicName: profile.clinicName,
          clinicAddress: profile.clinicAddress,
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        showToast("Profile updated successfully", "success");
        // Update local session
        if (session) {
          await updateSession({
            ...session,
            user: {
              ...session.user,
              fullName: updated.fullName,
            },
          });
        }
      } else {
        const errData = await res.json();
        showToast(errData.error || "Failed to update profile", "error");
      }
    } catch (err) {
      console.error("Save profile error:", err);
      showToast("Something went wrong", "error");
    } finally {
      setSaving(false);
    }
  }

  // Calculate completeness percentage
  const fields = [
    profile.fullName,
    profile.phone,
    profile.qualification,
    profile.experience,
    profile.specialization,
    profile.clinicName,
    profile.clinicAddress,
  ];
  const filledFieldsCount = fields.filter(Boolean).length;
  const completeness = Math.round((filledFieldsCount / fields.length) * 100);

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="skeleton h-28 w-full rounded-2xl"></div>
        <div className="skeleton h-80 w-full rounded-2xl"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Profile Card & Completeness */}
        <div className="w-full md:w-1/3 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white text-3xl font-bold shadow-xl shadow-teal-600/15 mb-4 z-10">
              {profile.fullName?.[0] || "D"}
            </div>
            <h2 className="text-xl font-bold text-slate-800">Dr. {profile.fullName}</h2>
            <p className="text-slate-500 text-sm">{profile.specialization || "General Practitioner"}</p>
            <p className="text-slate-400 text-xs mt-1">{profile.email}</p>

            <div className="w-full border-t border-slate-100 my-5"></div>

            {/* Completeness gauge */}
            <div className="w-full space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Profile Completeness</span>
                <span>{completeness}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${completeness}%` }}
                ></div>
              </div>
              <p className="text-[11px] text-slate-400 text-left pt-1">
                {completeness === 100
                  ? "Your profile is fully complete! Excellent."
                  : "Complete your profile to look professional on patient prescriptions."}
              </p>
            </div>

            <div className="w-full border-t border-slate-100 my-5"></div>

            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="w-full py-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-500 hover:text-red-600 hover:border-red-100 hover:bg-red-50/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout from Portal
            </button>
          </div>
        </div>

        {/* Edit Form Card */}
        <div className="w-full md:w-2/3">
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Profile Settings</h3>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                  <input
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="e.g. John Doe"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
                  />
                </div>

                {/* Email (Disabled) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    placeholder="email@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-slate-100 text-sm bg-slate-50 text-slate-400 cursor-not-allowed focus:outline-none"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="e.g. +1 555-0199"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
                  />
                </div>

                {/* Qualification */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Qualification</label>
                  <input
                    type="text"
                    value={profile.qualification}
                    onChange={(e) => setProfile((p) => ({ ...p, qualification: e.target.value }))}
                    placeholder="e.g. MBBS, MD, Nutrition Specialist"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
                  />
                </div>

                {/* Specialization */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Specialization</label>
                  <input
                    type="text"
                    value={profile.specialization}
                    onChange={(e) => setProfile((p) => ({ ...p, specialization: e.target.value }))}
                    placeholder="e.g. Clinical Nutrition, Diabetology"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
                  />
                </div>

                {/* Experience */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Years of Experience</label>
                  <input
                    type="number"
                    value={profile.experience}
                    onChange={(e) => setProfile((p) => ({ ...p, experience: e.target.value }))}
                    placeholder="e.g. 10"
                    min="0"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
                  />
                </div>

                {/* Clinic Name */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Clinic/Hospital Name</label>
                  <input
                    type="text"
                    value={profile.clinicName}
                    onChange={(e) => setProfile((p) => ({ ...p, clinicName: e.target.value }))}
                    placeholder="e.g. Wellness Clinic"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
                  />
                </div>

                {/* Clinic Address */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Clinic Address</label>
                  <textarea
                    value={profile.clinicAddress}
                    onChange={(e) => setProfile((p) => ({ ...p, clinicAddress: e.target.value }))}
                    placeholder="e.g. 123 Health Ave, Suite 400"
                    rows="3"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all resize-none"
                  ></textarea>
                </div>
              </div>

              {/* Submit */}
              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className={`px-6 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 text-white font-semibold text-sm rounded-xl hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 active:scale-[0.98] transition-all duration-300 ${
                    saving ? "opacity-75 cursor-not-allowed" : ""
                  }`}
                >
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
