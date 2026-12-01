import { NextResponse } from "next/server";

const STAC_SEARCH = "https://stac.dataspace.copernicus.eu/v1/search";
export const maxDuration = 30;

type PolygonGeometry = { type: "Polygon"; coordinates: number[][][] };

function polygonBbox(polygon: PolygonGeometry) {
  const points = polygon.coordinates?.[0] ?? [];
  const lons = points.map((point) => Number(point[0])).filter(Number.isFinite);
  const lats = points.map((point) => Number(point[1])).filter(Number.isFinite);
  if (lons.length < 4 || lats.length < 4) return null;
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

function polygonAreaKm2(polygon: PolygonGeometry) {
  const points = polygon.coordinates?.[0];
  if (!points || points.length < 4) return 0;
  const lat0 = points.reduce((sum, point) => sum + point[1], 0) / points.length * Math.PI / 180;
  const xs = points.map((point) => point[0] * 111.32 * Math.cos(lat0));
  const ys = points.map((point) => point[1] * 111.32);
  let area = 0;
  for (let i = 0; i < points.length - 1; i++) area += xs[i] * ys[i + 1] - xs[i + 1] * ys[i];
  return Math.abs(area) / 2;
}

function getPreviewUrl(assets: Record<string, any> | undefined) {
  if (!assets) return undefined;
  for (const key of ["thumbnail", "preview", "rendered_preview", "visual"]) {
    const href = assets[key]?.href;
    if (typeof href !== "string") continue;
    try {
      const url = new URL(href);
      if (url.protocol === "https:" && /\.(png|jpe?g|webp)(\?|$)/i.test(url.href)) return url.href;
    } catch { /* Ignore malformed or non-HTTPS asset links. */ }
  }
  return undefined;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ status: "unavailable", message: "Enter valid WGS84 latitude and longitude." }, { status: 400 });
  }

  const geometry = body?.geometry as PolygonGeometry | undefined;
  const points = geometry?.type === "Polygon" ? geometry.coordinates?.[0] : undefined;
  const validGeometry = Array.isArray(points) && points.length >= 4 && points.every((point) =>
    Array.isArray(point) && point.length >= 2 && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1])) &&
    Math.abs(Number(point[0])) <= 180 && Math.abs(Number(point[1])) <= 90);
  if (!geometry || !validGeometry) {
    return NextResponse.json({ status: "unavailable", message: "Select a valid parcel outline on the map before requesting satellite observations." }, { status: 400 });
  }

  const bbox = polygonBbox(geometry);
  if (!bbox) return NextResponse.json({ status: "unavailable", message: "The selected map area could not be interpreted. Please draw it again." }, { status: 400 });
  const now = new Date();
  const start = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);

  try {
    const response = await fetch(STAC_SEARCH, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects: geometry,
        datetime: start.toISOString() + "/" + now.toISOString(),
        query: { "eo:cloud_cover": { lte: 80 } },
        sortby: [{ field: "properties.datetime", direction: "desc" }],
        limit: 10
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) return NextResponse.json({ status: "unavailable", message: "Copernicus Sentinel-2 catalogue returned HTTP " + response.status + ". Please retry later; no satellite values were estimated." }, { status: 502 });

    const catalog = await response.json();
    const features = Array.isArray(catalog.features) ? catalog.features : [];
    if (!features.length) return NextResponse.json({
      status: "unavailable",
      message: "No Sentinel-2 Level-2A observations were found over this selected area in the last 180 days. Try a nearby area or a different date range.",
      source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A",
      areaSqKm: polygonAreaKm2(geometry), geometry, bbox
    });

    const observations = features.map((item: any) => ({
      sceneId: String(item.id ?? "Unknown scene"),
      date: item.properties?.datetime ?? item.properties?.start_datetime ?? null,
      cloudCover: typeof item.properties?.["eo:cloud_cover"] === "number" ? item.properties["eo:cloud_cover"] : undefined,
      previewUrl: getPreviewUrl(item.assets)
    }));
    const latestObservation = observations[0];
    const message = "Copernicus returned real Sentinel-2 L2A scene metadata for the selected area. Scene cloud cover is a whole-scene estimate, not a guarantee that the selected parcel is cloud-free. NDVI/NDWI raster processing is not part of this catalogue request, so no index values are displayed.";
    return NextResponse.json({
      status: "partial", message, observations, imageUrl: latestObservation?.previewUrl,
      sceneId: latestObservation?.sceneId, observationDate: latestObservation?.date, cloudCover: latestObservation?.cloudCover,
      source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A STAC",
      areaSqKm: polygonAreaKm2(geometry), geometry, bbox, observationCount: observations.length
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Copernicus Sentinel-2 catalogue request timed out. Please retry."
      : "Copernicus Sentinel-2 catalogue is temporarily unavailable. No satellite-derived values are available.";
    return NextResponse.json({ status: "unavailable", message }, { status: 502 });
  }
}