import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/mongodb";
import { createUser, sanitizeUser } from "@/lib/models/user";

export async function POST(request) {
  try {
    const { fullName, email, password, role } = await request.json();

    // Validation
    if (!fullName || !email || !password || !role) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    if (!["doctor", "patient"].includes(role)) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      );
    }

    const db = await getDb();

    // Check if user already exists
    const existingUser = await db
      .collection("users")
      .findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const userData = createUser({
      fullName,
      email,
      passwordHash,
      role,
    });

    const result = await db.collection("users").insertOne(userData);

    const user = { ...userData, _id: result.insertedId };

    // Link any existing patient records and diet charts (created by doctors) to this new user
    let linkedRecords = 0;
    if (role === "patient") {
      const userId = result.insertedId.toString();

      const patientResult = await db.collection("patients").updateMany(
        { email: email.toLowerCase() },
        { $set: { userId } }
      );
      linkedRecords += patientResult.modifiedCount;

      const chartResult = await db.collection("diet_charts").updateMany(
        { patientEmail: email.toLowerCase() },
        { $set: { userId } }
      );
      linkedRecords += chartResult.modifiedCount;
    }

    return NextResponse.json(
      {
        user: sanitizeUser(user),
        message: "Account created successfully",
        linkedRecords,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Something went wrong during sign up" },
      { status: 500 }
    );
  }
}
