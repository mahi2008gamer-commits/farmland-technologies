import { NextRequest, NextResponse } from "next/server";

const API_BASE = "https://lgd-json-api.vercel.app/api";
const allowedLevels = new Set(["states", "districts", "subdistricts", "villages"]);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const level = params.get("level") || "";
  if (!allowedLevels.has(level)) return NextResponse.json({ error: "Unsupported location level." }, { status: 400 });

  const upstreamParams = new URLSearchParams();
  for (const key of ["stateCode", "districtCode", "subdistrictCode", "page", "limit"]) {
    const value = params.get(key);
    if (value) upstreamParams.set(key, value);
  }
  if (!upstreamParams.has("limit")) upstreamParams.set("limit", "100");

  try {
    const response = await fetch(`${API_BASE}/${level}?${upstreamParams.toString()}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 }
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.error || "The India location directory is temporarily unavailable." }, { status: response.status });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Could not connect to the India location directory. Please try again later." }, { status: 502 });
  }
}
