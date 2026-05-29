export function createDietChart({
  patientId,
  patientEmail,
  doctorId,
  dietPlan,
}) {
  return {
    patientId,
    patientEmail: patientEmail.toLowerCase(),
    doctorId,
    createdAt: new Date(),
    dietPlan: {
      breakfast: dietPlan.breakfast || [],
      lunch: dietPlan.lunch || [],
      dinner: dietPlan.dinner || [],
      snacks: dietPlan.snacks || [],
    },
  };
}

export function formatDietChart(doc) {
  if (!doc) return null;
  return {
    ...doc,
    id: doc._id.toString(),
    _id: doc._id.toString(),
  };
}
