import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { formatDietChart } from "@/lib/models/dietChart";

export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const db = await getDb();
    const chart = await db
      .collection("diet_charts")
      .findOne({ _id: new ObjectId(id) });

    if (!chart) {
      return NextResponse.json(
        { error: "Diet chart not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(formatDietChart(chart));
  } catch (error) {
    console.error("Get diet chart error:", error);
    return NextResponse.json(
      { error: "Failed to fetch diet chart" },
      { status: 500 }
    );
  }
}
