import { NextRequest, NextResponse } from "next/server";
import { getCompactRecommendations } from "@/lib/recommendations";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawExclude = searchParams.get("exclude") || "";
    const limit = Number(searchParams.get("limit") || 3);
    const excludeIds = rawExclude
      .split(",")
      .map((s) => s.trim().split("__")[0])
      .filter(Boolean);

    const items = await getCompactRecommendations(excludeIds, limit);
    return NextResponse.json(
      { items },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (e) {
    console.error("[RecommendationsAPI]", e);
    return NextResponse.json({ items: [] }, { status: 200 });
  }
}
