import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { createDietChart, formatDietChart } from "@/lib/models/dietChart";

// GET - Get diet charts for a patient
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get("patientId");
    const patientEmail = searchParams.get("patientEmail");

    const db = await getDb();
    let query = {};

    if (patientId) {
      query.patientId = patientId;
    } else if (patientEmail) {
      query.patientEmail = patientEmail.toLowerCase();
    } else {
      return NextResponse.json(
        { error: "patientId or patientEmail required" },
        { status: 400 }
      );
    }

    const charts = await db
      .collection("diet_charts")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(charts.map(formatDietChart));
  } catch (error) {
    console.error("Get diet charts error:", error);
    return NextResponse.json(
      { error: "Failed to fetch diet charts" },
      { status: 500 }
    );
  }
}

// POST - Save a new diet chart
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const chartData = createDietChart({
      patientId: body.patientId,
      patientEmail: body.patientEmail,
      doctorId: session.user.uid,
      dietPlan: body.dietPlan,
    });

    const db = await getDb();
    const result = await db.collection("diet_charts").insertOne(chartData);

    const chartId = result.insertedId.toString();

    // Update the patient's hasDietChart status
    if (body.patientId) {
      await db
        .collection("patients")
        .updateOne(
          { _id: new ObjectId(body.patientId) },
          {
            $set: {
              hasDietChart: true,
              dietChartId: chartId,
              dietChartGeneratedAt: new Date(),
            },
          }
        );
    }

    const chart = { ...chartData, _id: result.insertedId };

    return NextResponse.json(formatDietChart(chart), { status: 201 });
  } catch (error) {
    console.error("Save diet chart error:", error);
    return NextResponse.json(
      { error: "Failed to save diet chart" },
      { status: 500 }
    );
  }
}
