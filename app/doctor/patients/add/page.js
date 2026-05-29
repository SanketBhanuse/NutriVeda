"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import ChipInput from "@/components/ui/ChipInput";

export default function AddPatientPage() {
  const router = useRouter();
  const showToast = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const [form, setForm] = useState({ name: "", age: "", email: "", contactNumber: "", weight: "", height: "", gender: "Male", bloodGroup: "" });
  const [conditions, setConditions] = useState([]);
  const [allergies, setAllergies] = useState([]);

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  function updateForm(key, value) { setForm((prev) => ({ ...prev, [key]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.age || !form.email || !form.contactNumber || !form.weight) {
      showToast("Please fill all required fields", "error"); return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, conditions, allergies }),
      });
      if (res.ok) {
        showToast("Patient added successfully", "success");
        router.push("/doctor/patients");
        router.refresh();
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to add patient", "error");
      }
    } catch (err) { showToast("Something went wrong", "error"); }
    finally { setIsLoading(false); }
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto animate-fade-in">
      <h1 className="text-xl font-bold text-slate-800 mb-6">Add Patient</h1>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <section>
          <h2 className="text-base font-semibold text-slate-700 mb-4">Basic Information</h2>
          <div className="space-y-3">
            <input type="text" placeholder="Full Name *" value={form.name} onChange={(e) => updateForm("name", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all" />
            <input type="number" placeholder="Age *" value={form.age} onChange={(e) => updateForm("age", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all" />
            <input type="email" placeholder="Email *" value={form.email} onChange={(e) => updateForm("email", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all" />
            <input type="tel" placeholder="Contact Number *" value={form.contactNumber} onChange={(e) => updateForm("contactNumber", e.target.value)} maxLength={10}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all" />
            {/* Gender */}
            <div className="flex gap-2">
              {["Male", "Female", "Other"].map((g) => (
                <button key={g} type="button" onClick={() => updateForm("gender", g)}
                  className={`flex-1 py-3 rounded-xl text-sm font-medium border transition-all ${form.gender === g ? "bg-teal-50 border-teal-500 text-teal-700" : "border-slate-200 text-slate-500 hover:border-slate-300"}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Health Metrics */}
        <section>
          <h2 className="text-base font-semibold text-slate-700 mb-4">Health Metrics</h2>
          <div className="space-y-3">
            <input type="number" step="0.1" placeholder="Weight (kg) *" value={form.weight} onChange={(e) => updateForm("weight", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all" />
            <input type="number" step="0.1" placeholder="Height (cm)" value={form.height} onChange={(e) => updateForm("height", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all" />
            <select value={form.bloodGroup} onChange={(e) => updateForm("bloodGroup", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all">
              <option value="">Select Blood Group</option>
              {bloodGroups.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>
        </section>

        {/* Medical Info */}
        <section>
          <h2 className="text-base font-semibold text-slate-700 mb-4">Medical Information</h2>
          <div className="space-y-5">
            <ChipInput title="Medical Conditions" items={conditions} onItemsChange={setConditions} placeholder="e.g. Diabetes, Hypertension" />
            <ChipInput title="Allergies" items={allergies} onItemsChange={setAllergies} placeholder="e.g. Peanuts, Shellfish" />
          </div>
        </section>

        <button type="submit" disabled={isLoading}
          className="w-full py-3.5 rounded-xl text-white font-semibold text-sm bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-lg shadow-teal-600/20 transition-all active:scale-[0.98] disabled:opacity-50">
          {isLoading ? "Adding..." : "Add Patient"}
        </button>
      </form>
    </div>
  );
}
