import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 86400;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("query") || "").trim();
  const level = searchParams.get("level") || "";
  if (!query || query.length > 300 || !["district", "mandal", "village"].includes(level)) {
    return NextResponse.json({ error: "A valid location query is required." }, { status: 400 });
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("q", query);
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "FarmlandTechnologies/1.0 (location map search)"
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error("Geocoding provider unavailable");
    const results = await response.json();
    const first = Array.isArray(results) ? results[0] : null;
    if (!first) return NextResponse.json({ error: "No map location found." }, { status: 404 });
    return NextResponse.json({
      lat: Number(first.lat),
      lon: Number(first.lon),
      displayName: first.display_name,
      level
    }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Location lookup is temporarily unavailable." }, { status: 503 });
  }
}
