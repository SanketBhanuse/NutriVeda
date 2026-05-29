"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function DoctorDashboard() {
  const { data: session } = useSession();
  const router = useRouter();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatients();
  }, []);

  async function fetchPatients() {
    try {
      const res = await fetch("/api/patients");
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
      }
    } catch (err) {
      console.error("Failed to fetch patients:", err);
    } finally {
      setLoading(false);
    }
  }

  const awaitingPatients = patients.filter((p) => !p.hasDietChart);
  const totalDietPlans = patients.filter((p) => p.hasDietChart).length;

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  })();

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="skeleton h-28 w-full rounded-2xl"></div>
        <div className="skeleton h-40 w-full rounded-2xl"></div>
        <div className="flex gap-4">
          <div className="skeleton h-36 flex-1 rounded-2xl"></div>
          <div className="skeleton h-36 flex-1 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in">
      {/* Greeting */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 rounded-2xl p-6 text-white shadow-xl shadow-teal-600/15">
        <p className="text-teal-100 text-sm">{greeting}</p>
        <h1 className="text-2xl font-bold mt-1">Dr. {session?.user?.fullName || "Doctor"}</h1>
        <p className="text-teal-100 text-sm mt-2">Your patient management dashboard</p>
      </div>

      {/* Patients Awaiting Diet Chart */}
      <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Patients Awaiting Diet Chart</h2>
            <p className="text-sm text-slate-500">{awaitingPatients.length} of {patients.length} patients need diet charts</p>
          </div>
          <Link href="/doctor/patients/add"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-xl hover:bg-teal-700 transition-colors shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Add Patient
          </Link>
        </div>

        {awaitingPatients.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <p className="font-medium">All caught up!</p>
            <p className="text-sm">No patients waiting for diet charts</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {awaitingPatients.slice(0, 5).map((p) => (
              <div key={p.id || p._id} onClick={() => router.push(`/doctor/patients/${p.id || p._id}`)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50/60 border border-amber-100 cursor-pointer hover:bg-amber-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold">{p.name?.[0]}</div>
                  <div>
                    <p className="font-medium text-sm text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.age} yrs • {p.gender}</p>
                  </div>
                </div>
                <span className="text-xs text-amber-600 font-medium">Pending</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Patient Overview */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Patient Overview</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center mb-3">
              <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </div>
            <p className="text-2xl font-bold text-slate-800">{patients.length}</p>
            <p className="text-sm text-slate-500 mt-1">Total Patients</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center mb-3">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
            </div>
            <p className="text-2xl font-bold text-slate-800">{totalDietPlans}</p>
            <p className="text-sm text-slate-500 mt-1">Diet Plans</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-4">
          <Link href="/doctor/patients/add"
            className="flex items-center gap-3 bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:border-teal-200 hover:shadow-md transition-all group cursor-pointer">
            <div className="w-11 h-11 rounded-xl bg-teal-50 group-hover:bg-teal-100 flex items-center justify-center transition-colors">
              <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
            </div>
            <div>
              <p className="font-semibold text-sm text-slate-800">Add Patient</p>
              <p className="text-xs text-slate-500">Register new patient</p>
            </div>
          </Link>
          <Link href="/doctor/diet-chart/create"
            className="flex items-center gap-3 bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:border-emerald-200 hover:shadow-md transition-all group cursor-pointer">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 group-hover:bg-emerald-100 flex items-center justify-center transition-colors">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            </div>
            <div>
              <p className="font-semibold text-sm text-slate-800">Create Diet Chart</p>
              <p className="text-xs text-slate-500">AI-powered plan</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
