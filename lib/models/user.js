import { ObjectId } from "mongodb";

export function createUser({ fullName, email, passwordHash, role }) {
  return {
    fullName,
    email: email.toLowerCase(),
    passwordHash,
    role, // 'doctor' or 'patient'
    isActive: true,
    createdAt: new Date(),
    // Doctor-specific fields
    phone: null,
    qualification: null,
    experience: null,
    specialization: null,
    clinicName: null,
    clinicAddress: null,
  };
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return {
    ...safe,
    _id: user._id.toString(),
    uid: user._id.toString(),
  };
}
