"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import Link from "next/link";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function DietChartDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const showToast = useToast();

  const [chart, setChart] = useState(null);
  const [patient, setPatient] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);

  // Recipe detail modal state
  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    loading: false,
    mealType: "",
    recipe: null,
    details: null,
  });

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    try {
      // 1. Fetch diet chart
      const chartRes = await fetch(`/api/diet-charts/${id}`);
      if (!chartRes.ok) {
        showToast("Diet chart not found", "error");
        router.push("/doctor/dashboard");
        return;
      }
      const chartData = await chartRes.json();
      setChart(chartData);

      // 2. Fetch patient details
      if (chartData.patientId) {
        const patientRes = await fetch(`/api/patients/${chartData.patientId}`);
        if (patientRes.ok) {
          const patientData = await patientRes.json();
          setPatient(patientData);
        }
      }

      // 3. Fetch doctor profile (the current logged-in doctor)
      const doctorRes = await fetch("/api/users/profile");
      if (doctorRes.ok) {
        const doctorData = await doctorRes.json();
        setDoctor(doctorData);
      }
    } catch (err) {
      console.error(err);
      showToast("Error loading chart details", "error");
    } finally {
      setLoading(false);
    }
  }

  async function viewRecipeDetail(mealType, recipe) {
    setDetailModal({
      isOpen: true,
      loading: true,
      mealType,
      recipe,
      details: null,
    });

    try {
      const res = await fetch("/api/recipes/detail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealType: mealType.charAt(0).toUpperCase() + mealType.slice(1),
          recipeName: recipe.name,
          calories: recipe.calories,
          time: recipe.time,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setDetailModal((prev) => ({
          ...prev,
          loading: false,
          details: data,
        }));
      } else {
        showToast("Failed to load recipe details", "error");
        setDetailModal((prev) => ({ ...prev, isOpen: false }));
      }
    } catch (err) {
      console.error(err);
      showToast("Error loading details", "error");
      setDetailModal((prev) => ({ ...prev, isOpen: false }));
    }
  }

  function handleDownloadPDF() {
    if (!chart || !patient) return;

    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const primaryColor = [46, 125, 111]; // #2E7D6F
      const darkColor = [30, 41, 59]; // #1E293B
      const mutedColor = [100, 116, 139]; // #64748B

      // 1. Header Banner
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, 210, 35, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("NUTRIVEDA", 15, 16);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(204, 251, 241);
      doc.text("Smart AI-Powered Nutrition Management", 15, 22);

      // Clinical Prescription text
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text("CLINICAL DIET CHART", 150, 18, { align: "left" });

      // 2. Doctor Info (Right Side) & Patient Info (Left Side)
      doc.setTextColor(...darkColor);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("PATIENT INFORMATION", 15, 48);
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...mutedColor);
      doc.text([
        `Name: ${patient.name}`,
        `Age / Gender: ${patient.age} yrs / ${patient.gender}`,
        `Weight / Height: ${patient.weight} kg ${patient.height ? `/ ${patient.height} cm` : ""}`,
        `Allergies: ${patient.allergies?.length ? patient.allergies.join(", ") : "None"}`,
        `Conditions: ${patient.conditions?.length ? patient.conditions.join(", ") : "None"}`
      ], 15, 54);

      // Doctor column (right align)
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...darkColor);
      doc.text("PRESCRIBING DOCTOR", 130, 48);
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...mutedColor);
      const docName = doctor ? `Dr. ${doctor.fullName}` : "Dr. Diet Consultant";
      const docQual = doctor?.qualification || "MBBS, Clinical Nutritionist";
      const docSpec = doctor?.specialization || "Nutrition & Dietetics";
      const docClinic = doctor?.clinicName || "NutriVeda Wellness Center";
      const docAddr = doctor?.clinicAddress || "Online Consultation Platform";
      
      doc.text([
        docName,
        docQual,
        docSpec,
        docClinic,
        docAddr
      ], 130, 54);

      // Divider Line
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(15, 88, 195, 88);

      // 3. Diet Chart Table
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...darkColor);
      doc.text("DAILY DIET PRESCRIPTION", 15, 96);

      const tableRows = [];
      const mealTypes = ["breakfast", "lunch", "dinner", "snacks"];
      
      mealTypes.forEach((type) => {
        const recipes = chart.dietPlan[type] || [];
        if (recipes.length === 0) {
          tableRows.push([
            type.toUpperCase(),
            "No specific meal recommendations selected.",
            "-",
            "-"
          ]);
        } else {
          recipes.forEach((r, idx) => {
            tableRows.push([
              idx === 0 ? type.toUpperCase() : "",
              r.name,
              `${r.calories} kcal`,
              `${r.time} mins`
            ]);
          });
        }
      });

      autoTable(doc, {
        startY: 102,
        head: [["MEAL TYPE", "RECOMMENDED DIET SUGGESTIONS", "CALORIES", "PREP TIME"]],
        body: tableRows,
        theme: "striped",
        headStyles: {
          fillColor: primaryColor,
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 9,
        },
        bodyStyles: {
          textColor: darkColor,
          fontSize: 9,
        },
        columnStyles: {
          0: { cellWidth: 35, fontStyle: "bold", textColor: primaryColor },
          1: { cellWidth: 100 },
          2: { cellWidth: 30, halign: "center" },
          3: { cellWidth: 25, halign: "center" },
        },
        margin: { left: 15, right: 15 },
        didParseCell: (data) => {
          // If a row cell has no meal type label, remove the top/bottom borders slightly for visually grouped rows
          if (data.column.index === 0 && data.cell.text[0] === "") {
            data.cell.styles.fillColor = [255, 255, 255];
          }
        }
      });

      // Footer
      const finalY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 200) + 15;
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(...mutedColor);
      doc.text("Guidelines: Practice mindful eating. Stay hydrated with 2.5L to 3L water daily.", 15, finalY);
      
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 282, 195, 282);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text("NutriVeda • HIPAA Compliant & Secure prescription", 15, 287);
        doc.text(`Page ${i} of ${pageCount}`, 180, 287);
      }

      doc.save(`DietChart_${patient.name.replace(/\s+/g, "_")}.pdf`);
      showToast("Diet Prescription PDF downloaded successfully!", "success");
    } catch (err) {
      console.error(err);
      showToast("Could not generate PDF", "error");
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="skeleton h-24 w-full rounded-2xl"></div>
        <div className="skeleton h-80 w-full rounded-2xl"></div>
      </div>
    );
  }

  if (!chart) {
    return (
      <div className="p-6 text-center text-slate-500">Diet chart not found.</div>
    );
  }

  const mealTypes = ["breakfast", "lunch", "dinner", "snacks"];

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in pb-16">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2">
          <Link
            href="/doctor/dashboard"
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-800 transition-colors shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Diet Prescription</h1>
            <p className="text-xs text-slate-500">Created on {new Date(chart.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        <button
          onClick={handleDownloadPDF}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-teal-600/20 active:scale-[0.98]"
        >
          <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download PDF
        </button>
      </div>

      {/* Patient Profile Widget */}
      {patient && (
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center text-xl font-bold border border-teal-100">
              {patient.name?.[0]}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">{patient.name}</h2>
              <p className="text-xs text-slate-500">{patient.age} yrs • {patient.gender} • {patient.contactNumber}</p>
              <p className="text-[10px] text-teal-600 font-semibold mt-1">Diagnosis: {patient.conditions?.join(", ") || "None"}</p>
            </div>
          </div>
          <div className="bg-slate-50 rounded-2xl px-4 py-3 border border-slate-100 flex gap-4 text-xs font-semibold text-slate-600">
            <div>
              <p className="text-[10px] text-slate-400 font-medium">WEIGHT</p>
              <p className="text-sm font-bold text-slate-700 mt-0.5">{patient.weight} kg</p>
            </div>
            <div className="w-px bg-slate-200"></div>
            <div>
              <p className="text-[10px] text-slate-400 font-medium">HEIGHT</p>
              <p className="text-sm font-bold text-slate-700 mt-0.5">{patient.height ? `${patient.height} cm` : "N/A"}</p>
            </div>
          </div>
        </div>
      )}

      {/* Diet Plan Meals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {mealTypes.map((mealType) => {
          const list = chart.dietPlan[mealType] || [];
          return (
            <div key={mealType} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
              <div className="border-b border-slate-50 pb-3 flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800 capitalize flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
                  {mealType}
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  {list.length} Item(s)
                </span>
              </div>

              {list.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs">
                  No meal items prescribed.
                </div>
              ) : (
                <div className="space-y-3">
                  {list.map((r) => (
                    <div
                      key={r.name}
                      onClick={() => viewRecipeDetail(mealType, r)}
                      className="p-3.5 rounded-2xl border border-slate-100 hover:border-teal-200 bg-slate-50/40 hover:bg-teal-50/10 transition-all cursor-pointer flex justify-between items-center group"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700 transition-colors line-clamp-1">{r.name}</p>
                        <div className="flex gap-2.5 text-[10px] text-slate-400 font-medium">
                          <span>🔥 {r.calories} kcal</span>
                          <span>⏱️ {r.time} mins</span>
                          <span>Digestibility: {r.digestibility || "Medium"}</span>
                        </div>
                      </div>
                      <svg className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Recipe details Slide-out Drawer / Overlay */}
      {detailModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setDetailModal((m) => ({ ...m, isOpen: false }))}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl relative animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setDetailModal((m) => ({ ...m, isOpen: false }))}
              className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {detailModal.loading ? (
              <div className="space-y-4 py-8">
                <div className="skeleton h-8 w-1/3 rounded-lg"></div>
                <div className="skeleton h-24 w-full rounded-2xl"></div>
                <div className="skeleton h-40 w-full rounded-2xl"></div>
              </div>
            ) : detailModal.details ? (
              <div className="space-y-6">
                <div>
                  <span className="text-[10px] px-2.5 py-1.5 rounded-full bg-teal-50 text-teal-700 font-semibold border border-teal-100 uppercase tracking-wide">
                    {detailModal.mealType} SUGGESTION
                  </span>
                  <h3 className="text-2xl font-bold text-slate-800 mt-3">{detailModal.details.name}</h3>
                  <div className="flex gap-4 mt-2 text-xs text-slate-500 font-medium">
                    <span>🔥 {detailModal.recipe.calories} kcal</span>
                    <span>⏱️ {detailModal.recipe.time} min prep time</span>
                    <span>🥣 Taste: {detailModal.recipe.taste?.[0] || "Sweet"}</span>
                  </div>
                </div>

                {/* Ingredients */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2.5">Ingredients</h4>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100/60">
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                      {detailModal.details.ingredients?.map((ing, i) => (
                        <li key={i} className="text-sm text-slate-600 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0"></span>
                          {ing}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Preparation Steps */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2.5">Preparation Steps</h4>
                  <ol className="space-y-3">
                    {detailModal.details.steps?.map((step, i) => (
                      <li key={i} className="flex gap-3 text-sm text-slate-600">
                        <span className="w-5 h-5 rounded-full bg-teal-50 text-teal-600 font-bold flex items-center justify-center shrink-0 text-xs">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Tips */}
                {detailModal.details.tips && (
                  <div className="bg-amber-50/50 rounded-2xl p-4 border border-amber-100 flex gap-3 text-sm text-amber-800">
                    <svg className="w-5 h-5 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <span className="font-bold">Clinical Tip: </span>
                      <span>{detailModal.details.tips}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
