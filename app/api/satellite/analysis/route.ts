import { NextResponse } from "next/server";

const STAC_SEARCH = "https://planetarycomputer.microsoft.com/api/stac/v1/search";
const DATA_API = "https://planetarycomputer.microsoft.com/api/data/v1";
export const maxDuration = 60;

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

function findStats(value: any, depth = 0): { mean: number; count: number } | null {
  if (!value || typeof value !== "object" || depth > 8) return null;
  if (typeof value.mean === "number" || typeof value.mean === "string") {
    const mean = Number(value.mean);
    const count = Number(value.count ?? value.sampleCount ?? value.valid_pixels ?? value.validPixelCount ?? 0);
    if (Number.isFinite(mean)) return { mean, count: Number.isFinite(count) ? count : 0 };
  }
  for (const child of Object.values(value)) {
    const found = findStats(child, depth + 1);
    if (found) return found;
  }
  return null;
}

async function getItemIndexMean(itemId: string, geometry: PolygonGeometry, assets: [string, string], expression: string) {
  const url = new URL(DATA_API + "/item/statistics");
  url.searchParams.set("collection", "sentinel-2-l2a");
  url.searchParams.set("item", itemId);
  url.searchParams.append("assets", assets[0]);
  url.searchParams.append("assets", assets[1]);
  url.searchParams.set("asset_as_band", "true");
  url.searchParams.set("expression", expression);
  url.searchParams.set("max_size", "2048");
  url.searchParams.set("histogram_range", "-1,1");
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/geo+json", Accept: "application/json" },
    body: JSON.stringify({ type: "Feature", properties: {}, geometry }),
    cache: "no-store",
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error("Public Sentinel-2 raster statistics failed (HTTP " + response.status + "). " + detail.slice(0, 220));
  }
  const payload = await response.json();
  const stats = findStats(payload);
  if (!stats) throw new Error("The public raster service returned no usable pixel statistics for " + itemId + ".");
  return stats;
}

async function calculateParcelIndices(itemId: string, geometry: PolygonGeometry) {
  // Planetary Computer expressions reference the actual STAC asset keys (B04, B08, B03),
  // not positional aliases such as b1/b2.
  // NDVI = (B08 - B04) / (B08 + B04)
  // NDWI (McFeeters) = (B03 - B08) / (B03 + B08)
  const [ndvi, ndwi] = await Promise.all([
    getItemIndexMean(itemId, geometry, ["B04", "B08"], "(B08-B04)/(B08+B04)"),
    getItemIndexMean(itemId, geometry, ["B03", "B08"], "(B03-B08)/(B03+B08)")
  ]);
  const validPixelCount = Math.min(ndvi.count || 0, ndwi.count || 0);
  if (!Number.isFinite(ndvi.mean) || !Number.isFinite(ndwi.mean)) {
    throw new Error("The selected Sentinel-2 scene did not return valid NDVI/NDWI statistics.");
  }
  return { ndviMean: ndvi.mean, ndwiMean: ndwi.mean, validPixelCount };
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
  const fromDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  const from = fromDate.toISOString();
  const to = now.toISOString();

  try {
    const catalogResponse = await fetch(STAC_SEARCH, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects: geometry,
        datetime: from + "/" + to,
        query: { "eo:cloud_cover": { lte: 60 } },
        sortby: [{ field: "properties.datetime", direction: "desc" }],
        limit: 30
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000)
    });

    if (!catalogResponse.ok) {
      return NextResponse.json({ status: "unavailable", message: "Microsoft Planetary Computer Sentinel-2 catalogue returned HTTP " + catalogResponse.status + ". Please retry later." }, { status: 502 });
    }
    const catalog = await catalogResponse.json();
    const features = Array.isArray(catalog.features) ? catalog.features : [];
    const usableScenes = features.filter((item: any) =>
      item?.id && item?.assets?.B03?.href && item?.assets?.B04?.href && item?.assets?.B08?.href &&
      Number(item?.properties?.["eo:cloud_cover"] ?? 100) <= 60
    );
    if (!usableScenes.length) {
      return NextResponse.json({
        status: "partial",
        message: "No suitable Sentinel-2 L2A scene with the required spectral bands was found over this parcel in the last 180 days. Try a larger parcel or retry later.",
        observations: [],
        source: "Microsoft Planetary Computer · Sentinel-2 L2A",
        areaSqKm: polygonAreaKm2(geometry), geometry, bbox, observationCount: features.length
      });
    }

    // Prefer the most recent scene with <=30% scene-wide cloud cover; otherwise use the
    // most recent available scene up to 60% cloud cover.
    const selectedScene = usableScenes.find((item: any) => Number(item.properties?.["eo:cloud_cover"] ?? 100) <= 30) ?? usableScenes[0];
    const observations = usableScenes.slice(0, 10).map((item: any) => ({
      sceneId: String(item.id),
      date: item.properties?.datetime ?? item.properties?.start_datetime ?? null,
      cloudCover: typeof item.properties?.["eo:cloud_cover"] === "number" ? item.properties["eo:cloud_cover"] : undefined,
      previewUrl: getPreviewUrl(item.assets)
    }));

    const indices = await calculateParcelIndices(String(selectedScene.id), geometry);
    if (indices.validPixelCount <= 0) {
      return NextResponse.json({
        status: "partial",
        message: "The selected Sentinel-2 scene covers the parcel, but the raster service did not report a valid pixel count. The index means are shown with this limitation.",
        ndviMean: indices.ndviMean,
        ndwiMean: indices.ndwiMean,
        indexPeriod: { from: selectedScene.properties?.datetime ?? from, to: selectedScene.properties?.datetime ?? to },
        statisticsResolutionM: 10,
        observations,
        sceneId: String(selectedScene.id),
        observationDate: selectedScene.properties?.datetime ?? null,
        cloudCover: selectedScene.properties?.["eo:cloud_cover"],
        source: "Microsoft Planetary Computer · Sentinel-2 L2A STAC + public raster statistics",
        areaSqKm: polygonAreaKm2(geometry), geometry, bbox, observationCount: features.length
      });
    }

    return NextResponse.json({
      status: "ready",
      message: "NDVI and NDWI were calculated from Sentinel-2 L2A spectral bands for the selected parcel polygon. Scene-level cloud cover is reported; residual clouds within the parcel may affect the indices, so review the acquisition date and cloud percentage.",
      ndviMean: indices.ndviMean,
      ndwiMean: indices.ndwiMean,
      validPixelCount: indices.validPixelCount,
      indexPeriod: { from: selectedScene.properties?.datetime ?? from, to: selectedScene.properties?.datetime ?? to },
      statisticsResolutionM: 10,
      observations,
      imageUrl: getPreviewUrl(selectedScene.assets),
      sceneId: String(selectedScene.id),
      observationDate: selectedScene.properties?.datetime ?? null,
      cloudCover: selectedScene.properties?.["eo:cloud_cover"],
      source: "Microsoft Planetary Computer · Sentinel-2 L2A STAC + public raster statistics",
      areaSqKm: polygonAreaKm2(geometry), geometry, bbox, observationCount: features.length
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Public Sentinel-2 processing failed.";
    return NextResponse.json({ status: "unavailable", message: message.slice(0, 500) }, { status: 502 });
  }
}
