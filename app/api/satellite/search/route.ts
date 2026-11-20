import { NextRequest, NextResponse } from "next/server";

const STAC = "https://earth-search.aws.element84.com/v1/search";
const COLLECTIONS = ["sentinel-2-l2a", "sentinel-1-grd"];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const dateRange = String(body.dateRange || "2024-01-01/2026-11-20");
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return NextResponse.json({ error: "Enter valid latitude and longitude coordinates." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}$/.test(dateRange)) {
      return NextResponse.json({ error: "Date range must use YYYY-MM-DD/YYYY-MM-DD format." }, { status: 400 });
    }
    const [start, end] = dateRange.split("/");
    if (start > end) return NextResponse.json({ error: "Start date must be before end date." }, { status: 400 });
    const delta = 0.015;
    const bbox = [longitude - delta, latitude - delta, longitude + delta, latitude + delta];
    const responses = await Promise.all(COLLECTIONS.map(async (collection) => {
      const response = await fetch(STAC, {
        method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/geo+json" },
        body: JSON.stringify({ collections: [collection], bbox, datetime: start + "T00:00:00Z/" + end + "T23:59:59Z", limit: 5 }),
        cache: "no-store", signal: AbortSignal.timeout(18000)
      });
      if (!response.ok) throw new Error(collection + " catalogue returned " + response.status);
      const data = await response.json();
      return (data.features || []).map((feature: any) => ({
        id: String(feature.id), collection,
        acquired: String(feature.properties?.datetime || feature.properties?.start_datetime || ""),
        platform: String(feature.properties?.platform || feature.properties?.constellation || "Sentinel"),
        cloudCover: typeof feature.properties?.["eo:cloud_cover"] === "number" ? feature.properties["eo:cloud_cover"] : null,
        assets: Object.keys(feature.assets || {}).filter((key) => ["visual", "thumbnail", "red", "green", "blue", "nir", "vv", "vh"].includes(key)).slice(0, 8),
        previewUrl: typeof (feature.assets?.thumbnail?.href || feature.assets?.visual?.href || feature.assets?.rendered_preview?.href) === "string" ? (feature.assets.thumbnail?.href || feature.assets.visual?.href || feature.assets.rendered_preview?.href) : null,
        itemUrl: String((feature.links || []).find((link: any) => link.rel === "self")?.href || ("https://earth-search.aws.element84.com/v1/collections/" + collection + "/items/" + feature.id))
      }));
    }));
    const scenes = responses.flat().sort((a, b) => b.acquired.localeCompare(a.acquired)).slice(0, 10);
    return NextResponse.json({ scenes, searched: { latitude, longitude, bbox, dateRange }, source: "Element 84 Earth Search STAC API" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown catalogue error";
    return NextResponse.json({ error: "Satellite catalogue unavailable: " + message + ". Try again shortly." }, { status: 502 });
  }
}
