"use client";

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

export default function PatientCard({ patient, onClick }) {
  const displayConditions = (patient.conditions || []).slice(0, 2);
  const hasMore = (patient.conditions || []).length > 2;

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl p-5 border border-slate-100 hover:border-teal-200 hover:shadow-lg hover:shadow-teal-600/5 transition-all duration-300 cursor-pointer group"
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold text-lg shrink-0 group-hover:scale-105 transition-transform">
          {patient.name?.[0] || "P"}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 truncate">
              {patient.name}
            </h3>
            {patient.hasDietChart ? (
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Diet Chart
              </span>
            ) : (
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.828a1 1 0 101.415-1.414L11 9.586V6z" clipRule="evenodd" />
                </svg>
                Pending
              </span>
            )}
          </div>

          <p className="text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-x-1.5">
            <span>{patient.age} yrs</span>
            <span>•</span>
            <span>{patient.gender}</span>
            {patient.weight && (
              <>
                <span>•</span>
                <span>{patient.weight}kg</span>
              </>
            )}
            {patient.hasDietChart && patient.dietChartGeneratedAt && (
              <>
                <span>•</span>
                <span className="text-teal-600 font-semibold bg-teal-50 px-2 py-0.5 rounded-md text-xs border border-teal-100/60">
                  Chart: {getTimeAgo(patient.dietChartGeneratedAt)}
                </span>
              </>
            )}
          </p>

          {displayConditions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {displayConditions.map((c) => (
                <span
                  key={c}
                  className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-md font-medium"
                >
                  {c}
                </span>
              ))}
              {hasMore && (
                <span className="px-2 py-0.5 text-slate-400 text-xs">
                  +{patient.conditions.length - 2} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
