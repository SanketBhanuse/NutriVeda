"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import Link from "next/link";

function getTimeAgo(date) {
  if (!date) return "";
  const now = new Date();
  const diff = now - new Date(date);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor(diff / (1000 * 60));

  if (days > 0) return `${days} ${days === 1 ? "day" : "days"} ago`;
  if (hours > 0) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  if (mins > 0) return `${mins} ${mins === 1 ? "min" : "mins"} ago`;
  return "Just now";
}

export default function PatientProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const showToast = useToast();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});

  useEffect(() => { fetchPatient(); }, [id]);

  async function fetchPatient() {
    try {
      const res = await fetch(`/api/patients/${id}`);
      if (res.ok) { const data = await res.json(); setPatient(data); setEditForm(data); }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  const bmi = patient?.height ? (patient.weight / Math.pow(patient.height / 100, 2)).toFixed(1) : "N/A";

  async function handleSaveEdit() {
    try {
      const res = await fetch(`/api/patients/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name, age: parseInt(editForm.age), weight: parseFloat(editForm.weight),
          height: editForm.height ? parseFloat(editForm.height) : null, gender: editForm.gender,
          bloodGroup: editForm.bloodGroup, email: editForm.email, contactNumber: editForm.contactNumber,
          conditions: typeof editForm.conditions === "string" ? editForm.conditions.split(",").map(s => s.trim()).filter(Boolean) : editForm.conditions,
          allergies: typeof editForm.allergies === "string" ? editForm.allergies.split(",").map(s => s.trim()).filter(Boolean) : editForm.allergies,
        }),
      });
      if (res.ok) { const updated = await res.json(); setPatient(updated); setShowEditModal(false); showToast("Patient updated", "success"); }
    } catch (err) { showToast("Failed to update", "error"); }
  }

  if (loading) return <div className="p-6"><div className="skeleton h-40 rounded-2xl mb-4"></div><div className="skeleton h-60 rounded-2xl"></div></div>;
  if (!patient) return <div className="p-6 text-center text-slate-500">Patient not found</div>;

  return (
    <div className="p-4 md:p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-slate-800">Patient Profile</h1>
        <button onClick={() => setShowEditModal(true)} className="p-2 rounded-xl hover:bg-teal-50 text-teal-600 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
      </div>

      {/* Profile Header */}
      <div className="bg-teal-50/60 rounded-2xl p-5 flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">{patient.name?.[0]}</div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">{patient.name}</h2>
          <p className="text-sm text-slate-500">{patient.age} yrs • {patient.gender}</p>
          {patient.bloodGroup && <span className="inline-block mt-1.5 px-2.5 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">Blood Group: {patient.bloodGroup}</span>}
        </div>
      </div>

      {/* Health Overview */}
      <Section title="Health Overview">
        <InfoRow label="Weight" value={`${patient.weight} kg`} />
        <InfoRow label="Height" value={patient.height ? `${patient.height} cm` : "N/A"} />
        <InfoRow label="BMI" value={bmi} />
      </Section>

      {/* Conditions */}
      <ChipSection title="Medical Conditions" items={patient.conditions} color="teal" />
      <ChipSection title="Allergies" items={patient.allergies} color="red" />

      {/* Contact */}
      <Section title="Contact Details">
        <InfoRow label="Email" value={patient.email} />
        <InfoRow label="Contact" value={patient.contactNumber} />
      </Section>

      {/* Diet Chart */}
      <Section title="Diet Chart">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <p className="text-sm text-slate-500">
            {patient.hasDietChart ? "Diet chart has been generated" : "No diet chart generated yet"}
          </p>
          {patient.hasDietChart && patient.dietChartGeneratedAt && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-100/60 animate-pulse-soft">
              {getTimeAgo(patient.dietChartGeneratedAt)}
            </span>
          )}
        </div>
        {patient.hasDietChart ? (
          <Link href={`/doctor/diet-chart/${patient.dietChartId}`}
            className="block w-full py-3 text-center bg-teal-600 text-white font-semibold rounded-xl hover:bg-teal-700 transition-colors text-sm">
            View Diet Chart
          </Link>
        ) : (
          <Link href={`/doctor/diet-chart/create?patientId=${id}`}
            className="block w-full py-3 text-center bg-teal-600 text-white font-semibold rounded-xl hover:bg-teal-700 transition-colors text-sm">
            Generate Diet Chart
          </Link>
        )}
      </Section>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowEditModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Edit Patient Details</h3>
            <div className="space-y-3">
              {[["Name", "name", "text"], ["Age", "age", "number"], ["Weight", "weight", "number"], ["Height", "height", "number"], ["Gender", "gender", "text"], ["Blood Group", "bloodGroup", "text"], ["Email", "email", "email"], ["Contact", "contactNumber", "tel"]].map(([label, key, type]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
                  <input type={type} value={editForm[key] || ""} onChange={(e) => setEditForm(prev => ({ ...prev, [key]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Conditions (comma separated)</label>
                <input type="text" value={Array.isArray(editForm.conditions) ? editForm.conditions.join(", ") : editForm.conditions || ""} onChange={(e) => setEditForm(prev => ({ ...prev, conditions: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Allergies (comma separated)</label>
                <input type="text" value={Array.isArray(editForm.allergies) ? editForm.allergies.join(", ") : editForm.allergies || ""} onChange={(e) => setEditForm(prev => ({ ...prev, allergies: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowEditModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
              <button onClick={handleSaveEdit} className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-medium hover:bg-teal-700">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-6">
      <h3 className="text-base font-semibold text-slate-700 mb-3">{title}</h3>
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">{children}</div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-2.5 border-b border-slate-50 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-800">{value}</span>
    </div>
  );
}

function ChipSection({ title, items, color }) {
  const colorMap = { teal: "bg-teal-50 text-teal-700 border-teal-200", red: "bg-red-50 text-red-700 border-red-200" };
  return (
    <div className="mb-6">
      <h3 className="text-base font-semibold text-slate-700 mb-3">{title}</h3>
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
        {(!items || items.length === 0) ? <p className="text-sm text-slate-400">None</p> : (
          <div className="flex flex-wrap gap-2">
            {items.map((item) => <span key={item} className={`px-3 py-1 rounded-full text-xs font-medium border ${colorMap[color]}`}>{item}</span>)}
          </div>
        )}
      </div>
    </div>
  );
}
