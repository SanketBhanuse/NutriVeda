import { ObjectId } from "mongodb";

export function createPatient({
  doctorId,
  name,
  age,
  gender,
  weight,
  height,
  bloodGroup,
  email,
  contactNumber,
  conditions,
  allergies,
}) {
  return {
    doctorId,
    name,
    age: parseInt(age),
    gender,
    weight: parseFloat(weight),
    height: height ? parseFloat(height) : null,
    bloodGroup: bloodGroup || null,
    email: email.toLowerCase(),
    contactNumber,
    conditions: conditions || [],
    allergies: allergies || [],
    hasDietChart: false,
    dietChartId: null,
    dietChartGeneratedAt: null,
    createdAt: new Date(),
  };
}

export function formatPatient(doc) {
  if (!doc) return null;
  return {
    ...doc,
    id: doc._id.toString(),
    _id: doc._id.toString(),
  };
}

export function getTimeAgo(date) {
  if (!date) return "";
  const now = new Date();
  const diff = now - new Date(date);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor(diff / (1000 * 60 * 60));

  if (days > 0) return `${days} ${days === 1 ? "day" : "days"} ago`;
  if (hours > 0) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  return "Just now";
}
