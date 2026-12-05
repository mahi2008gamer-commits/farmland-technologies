import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query || query.length < 4 || query.length > 300) {
    return NextResponse.json({ error: "A complete village location is required." }, { status: 400 });
  }

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "in");
  url.searchParams.set("addressdetails", "1");

  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "FarmlandTechnologies/1.0 (https://farmland-technologies.vercel.app)"
      },
      next: { revalidate: 86400 }
    });
    if (!response.ok) return NextResponse.json({ error: "The map search service is temporarily unavailable." }, { status: 502 });
    const results = await response.json();
    return NextResponse.json(results, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Could not find this village on the map right now." }, { status: 502 });
  }
}
