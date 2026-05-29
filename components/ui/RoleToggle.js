"use client";

export default function RoleToggle({ isDoctorRole, onRoleChanged }) {
  return (
    <div className="flex rounded-2xl bg-slate-100 p-1.5 gap-1">
      <button
        type="button"
        onClick={() => onRoleChanged(true)}
        className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ${
          isDoctorRole
            ? "bg-teal-600 text-white shadow-lg shadow-teal-600/30"
            : "text-slate-500 hover:text-slate-700"
        }`}
      >
        <span className="flex items-center justify-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Doctor
        </span>
      </button>
      <button
        type="button"
        onClick={() => onRoleChanged(false)}
        className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition-all duration-300 ${
          !isDoctorRole
            ? "bg-teal-600 text-white shadow-lg shadow-teal-600/30"
            : "text-slate-500 hover:text-slate-700"
        }`}
      >
        <span className="flex items-center justify-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          Patient
        </span>
      </button>
    </div>
  );
}
