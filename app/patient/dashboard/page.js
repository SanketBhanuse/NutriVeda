"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useToast } from "@/components/ui/Toast";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function PatientDashboardPage() {
  const { data: session } = useSession();
  const showToast = useToast();

  const [patient, setPatient] = useState(null);
  const [chart, setChart] = useState(null);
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
    if (session?.user?.email) {
      fetchPatientData();
    }
  }, [session]);

  async function fetchPatientData() {
    try {
      // 1. Fetch patient clinical record from the enhanced endpoint
      const patientRes = await fetch("/api/patients");
      let activePatient = null;
      if (patientRes.ok) {
        const patientsList = await patientRes.json();
        if (patientsList.length > 0) {
          activePatient = patientsList[0];
          setPatient(activePatient);
        }
      }

      // 2. Fetch active diet chart
      const email = session.user.email;
      const chartRes = await fetch(`/api/diet-charts?patientEmail=${encodeURIComponent(email)}`);
      let activeChart = null;
      if (chartRes.ok) {
        const chartsList = await chartRes.json();
        if (chartsList.length > 0) {
          activeChart = chartsList[0];
          setChart(activeChart);
        }
      }

      // 3. Fetch prescribing doctor info
      if (activeChart?.doctorId) {
        const doctorRes = await fetch(`/api/users/${activeChart.doctorId}/public`);
        if (doctorRes.ok) {
          const doctorData = await doctorRes.json();
          setDoctor(doctorData);
        }
      }
    } catch (err) {
      console.error(err);
      showToast("Error loading health dashboard", "error");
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

      // 2. Patient Info (Left Side) & Prescription Details (Right Side)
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

      // Doctor / Prescription Info column (right side)
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...darkColor);
      doc.text("PRESCRIBING DOCTOR", 130, 48);
      
      const docName = doctor ? `Dr. ${doctor.fullName}` : "Dr. Diet Consultant";
      const docQual = doctor?.qualification || "Clinical Nutritionist";
      const docSpec = doctor?.specialization || "Nutrition & Dietetics";

      doc.setFont("helvetica", "normal");
      doc.setTextColor(...mutedColor);
      doc.text([
        docName,
        docQual,
        docSpec,
        `Chart ID: #${chart.id.slice(-6).toUpperCase()}`,
        `Generated: ${new Date(chart.createdAt).toLocaleDateString()}`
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
        margin: { left: 15, right: 15 }
      });

      // Footer text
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

      doc.save(`MyDietChart_NutriVeda.pdf`);
      showToast("Your Diet Plan PDF is downloaded!", "success");
    } catch (err) {
      console.error(err);
      showToast("Could not generate PDF", "error");
    }
  }

  // Calculate BMI and classify
  const heightInM = patient?.height ? patient.height / 100 : 0;
  const bmi = patient?.weight && heightInM ? (patient.weight / (heightInM * heightInM)).toFixed(1) : null;

  const bmiDetails = (() => {
    if (!bmi) return { label: "N/A", color: "text-slate-400", bg: "bg-slate-100", desc: "No metric records." };
    const val = parseFloat(bmi);
    if (val < 18.5) return { label: "Underweight", color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-100", desc: "Nutritional intake may need adjustment." };
    if (val < 25) return { label: "Normal Weight", color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100", desc: "Excellent, your BMI is in a very healthy range." };
    if (val < 30) return { label: "Overweight", color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-100", desc: "Mindful AI diets are recommended." };
    return { label: "Obese", color: "text-red-600", bg: "bg-red-50", border: "border-red-100", desc: "Clinical diet restriction is recommended." };
  })();

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="skeleton h-28 w-full rounded-2xl"></div>
        <div className="skeleton h-48 w-full rounded-2xl"></div>
      </div>
    );
  }

  const mealTypes = ["breakfast", "lunch", "dinner", "snacks"];

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in pb-16">
      {/* Patient Greetings */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 rounded-3xl p-6 text-white shadow-xl shadow-teal-600/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-6 -mt-6"></div>
        <div>
          <p className="text-teal-100 text-sm">Hello,</p>
          <h1 className="text-2xl font-bold mt-0.5">{session?.user?.fullName || "Patient"}</h1>
          <p className="text-teal-100 text-xs mt-1.5">Welcome to your personalized AI health & nutrition workspace.</p>
        </div>
        {chart && (
          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs rounded-xl transition-all active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download PDF Plan
          </button>
        )}
      </div>

      {/* Metrics Row */}
      {patient ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Weight & Height */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Metrics Overview</p>
              <div className="flex gap-4 mt-2">
                <div>
                  <span className="text-2xl font-bold text-slate-800">{patient.weight}</span>
                  <span className="text-xs text-slate-400 ml-1">kg</span>
                </div>
                <div className="w-px bg-slate-200"></div>
                <div>
                  <span className="text-2xl font-bold text-slate-800">{patient.height || "N/A"}</span>
                  <span className="text-xs text-slate-400 ml-1">cm</span>
                </div>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          {/* Calculated BMI */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Body Mass Index (BMI)</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-slate-800">{bmi || "N/A"}</span>
                {bmi && (
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${bmiDetails.bg} ${bmiDetails.color}`}>
                    {bmiDetails.label}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">{bmiDetails.desc}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>

          {/* Clinical Profile Tagging */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Clinical Warnings</p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {patient.conditions?.length ? (
                  patient.conditions.map((c) => (
                    <span key={c} className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-400">No medical condition warnings</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Known Allergies</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {patient.allergies?.length ? (
                  patient.allergies.map((a) => (
                    <span key={a} className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-semibold border border-red-100">
                      {a}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-400">No food allergies recorded</span>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm text-center text-slate-400 text-sm">
          No diagnostic metrics recorded by your doctor yet.
        </div>
      )}

      {/* Diet Chart Section */}
      {chart ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <h2 className="text-lg font-bold text-slate-800">My Personalized Diet Plan</h2>
            {doctor && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-teal-50 rounded-xl border border-teal-100">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center text-[10px] font-bold">{doctor.fullName?.[0]}</div>
                <div>
                  <p className="text-xs font-semibold text-teal-800">Dr. {doctor.fullName}</p>
                  {doctor.specialization && <p className="text-[10px] text-teal-600">{doctor.specialization}</p>}
                </div>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {mealTypes.map((mealType) => {
              const list = chart.dietPlan[mealType] || [];
              return (
                <div key={mealType} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
                  <div className="border-b border-slate-50 pb-3 flex justify-between items-center">
                    <h3 className="text-base font-bold text-slate-800 capitalize flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
                      {mealType}
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {list.length} item(s)
                    </span>
                  </div>

                  {list.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 text-xs">
                      No dietary items prescribed.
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
                              <span>⏱️ {r.time} mins prep</span>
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
        </div>
      ) : (
        <div className="bg-white rounded-3xl py-16 border border-slate-100 shadow-sm text-center flex flex-col items-center justify-center max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 mb-4 animate-pulse-soft">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-800">Diet Plan in Progress</h2>
          <p className="text-slate-500 text-sm mt-1 max-w-md px-6">
            Your clinical nutritionist is currently crafting a customized AI-powered diet plan aligned with your diagnostic metrics. 
            Check back here shortly!
          </p>
        </div>
      )}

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
                    {detailModal.mealType} RECOMMENDATION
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
                      <span className="font-bold">Nutrition Guideline: </span>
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
