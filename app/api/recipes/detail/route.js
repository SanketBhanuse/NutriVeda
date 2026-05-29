import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { mealType, recipeName, calories, time } = await request.json();

    const response = await fetch(process.env.N8N_RECIPE_DETAIL_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mealType, recipeName, calories, time }),
    });

    if (!response.ok) {
      throw new Error("Failed to fetch recipe detail");
    }

    const raw = await response.json();
    const data = raw.output || raw;

    return NextResponse.json({
      name: data.name || "",
      ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
      steps: Array.isArray(data.steps) ? data.steps : [],
      tips: data.tips || "",
    });
  } catch (error) {
    console.error("Recipe detail error:", error);
    return NextResponse.json(
      { error: "Failed to load recipe" },
      { status: 500 }
    );
  }
}
