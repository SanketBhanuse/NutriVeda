import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getDb } from "@/lib/mongodb";
import { createPatient, formatPatient } from "@/lib/models/patient";

// GET - List patients for the logged-in doctor
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter"); // 'pending' or null

    const query = {};
    if (session.user.role === "doctor") {
      query.doctorId = session.user.uid;
      if (filter === "pending") {
        query.hasDietChart = false;
      }
    } else if (session.user.role === "patient") {
      query.email = session.user.email.toLowerCase();
    } else {
      return NextResponse.json({ error: "Invalid role" }, { status: 403 });
    }

    const patients = await db
      .collection("patients")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(patients.map(formatPatient));
  } catch (error) {
    console.error("Get patients error:", error);
    return NextResponse.json(
      { error: "Failed to fetch patients" },
      { status: 500 }
    );
  }
}

// POST - Add a new patient
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const patientData = createPatient({
      ...body,
      doctorId: session.user.uid,
    });

    const db = await getDb();

    // Prevent duplicate patients for the same doctor
    const existingPatient = await db
      .collection("patients")
      .findOne({
        doctorId: session.user.uid,
        email: body.email.toLowerCase(),
      });

    if (existingPatient) {
      return NextResponse.json(
        { error: "Patient with this email is already in your list" },
        { status: 409 }
      );
    }

    const result = await db.collection("patients").insertOne(patientData);

    const patient = { ...patientData, _id: result.insertedId };

    return NextResponse.json(formatPatient(patient), { status: 201 });
  } catch (error) {
    console.error("Add patient error:", error);
    return NextResponse.json(
      { error: "Failed to add patient" },
      { status: 500 }
    );
  }
}
