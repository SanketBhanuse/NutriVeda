"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PatientCard from "@/components/ui/PatientCard";
import Link from "next/link";

export default function PatientsListPage() {
  const router = useRouter();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | pending

  useEffect(() => { fetchPatients(); }, []);

  async function fetchPatients() {
    try {
      const res = await fetch("/api/patients");
      if (res.ok) setPatients(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  const filtered = patients.filter((p) => {
    const matchFilter = filter === "all" || (filter === "pending" && !p.hasDietChart);
    const matchSearch = !searchQuery || p.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div className="p-4 md:p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-slate-800">Patients List</h1>
        <Link href="/doctor/patients/add" className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-xl hover:bg-teal-700 transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add
        </Link>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-2.5 mb-4">
        <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search patients..."
          className="flex-1 text-sm bg-transparent outline-none" />
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 mb-5">
        {[{ label: "All Patients", value: "all" }, { label: "Pending Diet Chart", value: "pending" }].map((f) => (
          <button key={f.value} onClick={() => setFilter(f.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${filter === f.value ? "bg-teal-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-2xl"></div>)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <svg className="w-16 h-16 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          <p className="font-semibold text-lg">No Patients Found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <PatientCard key={p.id || p._id} patient={p} onClick={() => router.push(`/doctor/patients/${p.id || p._id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}
