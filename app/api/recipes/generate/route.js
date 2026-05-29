import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { mealType, patient } = await request.json();

    const response = await fetch(process.env.N8N_DIET_RECIPES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mealType,
        patient: {
          age: patient.age,
          weight: patient.weight,
          conditions: patient.conditions,
          allergies: patient.allergies,
        },
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to fetch recipes from n8n");
    }

    const data = await response.json();
    const recipes = (data.recipes || []).map((json) => ({
      name: json.name,
      calories: json.calories,
      time: json.preparationTime,
      taste: [mapTaste(json.tasteProfile)],
      digestibility: mapDigestibility(json.digestibility),
    }));

    return NextResponse.json({ recipes });
  } catch (error) {
    console.error("Recipe generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate recipes" },
      { status: 500 }
    );
  }
}

function mapTaste(taste) {
  if (!taste) return "Sweet";
  const t = taste.toLowerCase();
  if (t.includes("hot")) return "Hot";
  if (t.includes("cold")) return "Cold";
  if (t.includes("sour")) return "Sour";
  if (t.includes("bitter")) return "Bitter";
  return "Sweet";
}

function mapDigestibility(value) {
  if (!value) return "Medium";
  const v = value.toLowerCase();
  if (v.includes("easy")) return "High";
  if (v.includes("moderate")) return "Medium";
  return "Low";
}
