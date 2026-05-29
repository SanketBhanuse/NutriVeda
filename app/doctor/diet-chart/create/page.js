"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/Toast";

function DietChartCreateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToast();

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [generating, setGenerating] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
    snacks: false,
  });

  // State for AI-generated recipe lists
  const [generatedRecipes, setGeneratedRecipes] = useState({
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  });

  // State for chosen items in the diet chart
  const [dietPlan, setDietPlan] = useState({
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  });

  // Recipe detail modal state
  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    loading: false,
    mealType: "",
    recipe: null,
    details: null, // { name, ingredients, steps, tips }
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  async function fetchPatients() {
    try {
      const res = await fetch("/api/patients");
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
        
        // Check if patientId was passed in query params
        const queryPatientId = searchParams.get("patientId");
        if (queryPatientId) {
          setSelectedPatientId(queryPatientId);
          const found = data.find((p) => (p.id || p._id) === queryPatientId);
          if (found) {
            setSelectedPatient(found);
          }
        }
      } else {
        showToast("Failed to load patients list", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error loading patients", "error");
    } finally {
      setLoadingPatients(false);
    }
  }

  function handlePatientChange(patientId) {
    setSelectedPatientId(patientId);
    if (!patientId) {
      setSelectedPatient(null);
      setGeneratedRecipes({ breakfast: [], lunch: [], dinner: [], snacks: [] });
      setDietPlan({ breakfast: [], lunch: [], dinner: [], snacks: [] });
      return;
    }
    const found = patients.find((p) => (p.id || p._id) === patientId);
    setSelectedPatient(found);
    // Reset diet chart state
    setGeneratedRecipes({ breakfast: [], lunch: [], dinner: [], snacks: [] });
    setDietPlan({ breakfast: [], lunch: [], dinner: [], snacks: [] });
  }

  async function handleAIGenerate(mealType) {
    if (!selectedPatient) {
      showToast("Please select a patient first", "warning");
      return;
    }

    setGenerating((prev) => ({ ...prev, [mealType]: true }));
    try {
      const res = await fetch("/api/recipes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealType: mealType.charAt(0).toUpperCase() + mealType.slice(1),
          patient: {
            age: selectedPatient.age,
            weight: selectedPatient.weight,
            conditions: selectedPatient.conditions || [],
            allergies: selectedPatient.allergies || [],
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedRecipes((prev) => ({
          ...prev,
          [mealType]: data.recipes || [],
        }));
        showToast(`Suggested recipes generated for ${mealType}!`, "success");
      } else {
        showToast(`Failed to generate suggestions for ${mealType}`, "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error connecting to AI service", "error");
    } finally {
      setGenerating((prev) => ({ ...prev, [mealType]: false }));
    }
  }

  // Toggle selection of a recipe into the diet chart
  function toggleRecipeSelection(mealType, recipe) {
    const isSelected = dietPlan[mealType].some((r) => r.name === recipe.name);
    if (isSelected) {
      setDietPlan((prev) => ({
        ...prev,
        [mealType]: prev[mealType].filter((r) => r.name !== recipe.name),
      }));
    } else {
      setDietPlan((prev) => ({
        ...prev,
        [mealType]: [...prev[mealType], recipe],
      }));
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

  async function handleSaveChart() {
    const totalSelected =
      dietPlan.breakfast.length +
      dietPlan.lunch.length +
      dietPlan.dinner.length +
      dietPlan.snacks.length;

    if (totalSelected === 0) {
      showToast("Please select at least one recipe to include in the plan", "warning");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/diet-charts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: selectedPatient.id || selectedPatient._id,
          patientEmail: selectedPatient.email,
          dietPlan: dietPlan,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        showToast("Diet Chart saved successfully!", "success");
        router.push(`/doctor/diet-chart/${data.id}`);
      } else {
        showToast("Failed to save diet chart", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Error saving diet plan", "error");
    } finally {
      setSaving(false);
    }
  }

  const mealTypes = ["breakfast", "lunch", "dinner", "snacks"];

  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Create AI Diet Chart</h1>
          <p className="text-slate-500 text-sm mt-1">Generate personalized, AI-powered health charts aligned with patient diagnostics</p>
        </div>
        <button
          onClick={handleSaveChart}
          disabled={saving || !selectedPatient}
          className={`px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all shadow-md ${
            !selectedPatient
              ? "bg-slate-300 cursor-not-allowed"
              : "bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-teal-600/20 active:scale-[0.98]"
          }`}
        >
          {saving ? "Saving Chart..." : "Save Diet Chart"}
        </button>
      </div>

      {/* Patient Selector */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex flex-col md:flex-row gap-5 items-stretch md:items-center">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Select Patient</label>
          <select
            value={selectedPatientId}
            onChange={(e) => handlePatientChange(e.target.value)}
            disabled={loadingPatients}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 bg-white transition-all"
          >
            <option value="">-- Choose a Patient --</option>
            {patients.map((p) => (
              <option key={p.id || p._id} value={p.id || p._id}>
                {p.name} ({p.age}y, {p.gender})
              </option>
            ))}
          </select>
        </div>

        {selectedPatient && (
          <div className="flex-[2] bg-teal-50/50 rounded-2xl p-4 border border-teal-100 flex flex-wrap gap-x-6 gap-y-2 items-center text-sm">
            <div>
              <span className="text-slate-500">Weight: </span>
              <span className="font-semibold text-slate-800">{selectedPatient.weight} kg</span>
            </div>
            <div>
              <span className="text-slate-500">Height: </span>
              <span className="font-semibold text-slate-800">{selectedPatient.height ? `${selectedPatient.height} cm` : "N/A"}</span>
            </div>
            <div>
              <span className="text-slate-500">Conditions: </span>
              <span className="font-semibold text-slate-800">
                {selectedPatient.conditions?.length ? selectedPatient.conditions.join(", ") : "None"}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Allergies: </span>
              <span className="font-semibold text-slate-800 text-red-600">
                {selectedPatient.allergies?.length ? selectedPatient.allergies.join(", ") : "None"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main Meal Builder Area */}
      {selectedPatient ? (
        <div className="space-y-6">
          {mealTypes.map((mealType) => {
            const hasGenerated = generatedRecipes[mealType].length > 0;
            const chosenList = dietPlan[mealType];

            return (
              <div key={mealType} className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 capitalize">{mealType}</h3>
                    <p className="text-xs text-slate-400">
                      {chosenList.length === 0
                        ? "No recipes added yet"
                        : `${chosenList.length} recipe(s) selected`}
                    </p>
                  </div>
                  <button
                    onClick={() => handleAIGenerate(mealType)}
                    disabled={generating[mealType]}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-50 text-teal-700 border border-teal-100 text-xs font-semibold rounded-xl hover:bg-teal-100/60 active:scale-[0.98] transition-all"
                  >
                    {generating[mealType] ? (
                      <>
                        <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Generating...
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        AI Generate
                      </>
                    )}
                  </button>
                </div>

                {/* Display Selection Summary */}
                {chosenList.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {chosenList.map((r) => (
                      <span key={r.name} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 text-white rounded-full text-xs font-medium">
                        {r.name} ({r.calories} kcal)
                        <button
                          onClick={() => toggleRecipeSelection(mealType, r)}
                          className="hover:text-red-200 focus:outline-none"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Generation suggestions block */}
                {generating[mealType] ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                    <div className="skeleton h-32 w-full rounded-2xl"></div>
                    <div className="skeleton h-32 w-full rounded-2xl"></div>
                  </div>
                ) : hasGenerated ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                    {generatedRecipes[mealType].map((recipe) => {
                      const isSelected = chosenList.some((r) => r.name === recipe.name);
                      return (
                        <div
                          key={recipe.name}
                          className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
                            isSelected
                              ? "bg-teal-50/40 border-teal-200 shadow-sm"
                              : "bg-slate-50/40 border-slate-100 hover:border-slate-200"
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="font-semibold text-slate-800 text-sm line-clamp-2">{recipe.name}</h4>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                                {recipe.calories} kcal
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 font-medium">
                                {recipe.taste?.[0] || "Sweet"}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 font-medium">
                                {recipe.time} min
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 font-medium">
                                Digestibility: {recipe.digestibility}
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2.5 mt-4 border-t border-slate-100/60 pt-3">
                            <button
                              onClick={() => viewRecipeDetail(mealType, recipe)}
                              className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                            >
                              View Recipe
                            </button>
                            <button
                              onClick={() => toggleRecipeSelection(mealType, recipe)}
                              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                                isSelected
                                  ? "bg-red-50 hover:bg-red-100 text-red-600"
                                  : "bg-teal-600 hover:bg-teal-700 text-white shadow-sm"
                              }`}
                            >
                              {isSelected ? "Remove" : "Add to Chart"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-slate-50/50 rounded-2xl py-6 text-center text-slate-400 border border-dashed border-slate-200">
                    <p className="text-xs font-medium">No recipes generated yet</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Click the "AI Generate" button to fetch tailored recommendations</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl py-16 border border-slate-100 shadow-sm text-center text-slate-400 flex flex-col items-center justify-center">
          <svg className="w-16 h-16 text-slate-200 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <p className="font-semibold text-slate-500">No Patient Selected</p>
          <p className="text-sm text-slate-400 mt-1 max-w-sm">Please select a patient from the list above to get health metrics and generate AI meal plans.</p>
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

export default function DietChartCreatePage() {
  return (
    <Suspense fallback={
      <div className="p-6 space-y-4">
        <div className="skeleton h-20 w-full rounded-2xl"></div>
        <div className="skeleton h-40 w-full rounded-2xl"></div>
      </div>
    }>
      <DietChartCreateContent />
    </Suspense>
  );
}
