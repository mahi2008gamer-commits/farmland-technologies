import { NextResponse } from "next/server";

const STAC = "https://planetarycomputer.microsoft.com/api/stac/v1/search";
const DATA = "https://planetarycomputer.microsoft.com/api/data/v1";
export const maxDuration = 60;

function circlePolygon(lat: number, lon: number, radiusKm = 1) {
  const points: number[][] = [];
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const dLat = (radiusKm / 111.32) * Math.cos(angle);
    const dLon = (radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180))) * Math.sin(angle);
    points.push([lon + dLon, lat + dLat]);
  }
  return { type: "Polygon", coordinates: [points] };
}

function polygonBbox(polygon: any) {
  const points = Array.isArray(polygon?.coordinates?.[0]) ? polygon.coordinates[0] : [];
  const lons = points.map((p: number[]) => Number(p[0])).filter(Number.isFinite);
  const lats = points.map((p: number[]) => Number(p[1])).filter(Number.isFinite);
  if (lons.length < 4 || lats.length < 4) return null;
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}
function polygonAreaKm2(polygon: any) {
  const points = polygon?.coordinates?.[0] as number[][] | undefined;
  if (!points || points.length < 4) return 0;
  const lat0 = points.reduce((sum, p) => sum + p[1], 0) / points.length * Math.PI / 180;
  const xs = points.map(p => p[0] * 111.32 * Math.cos(lat0));
  const ys = points.map(p => p[1] * 111.32);
  let area = 0;
  for (let i=0;i<points.length-1;i++) area += xs[i]*ys[i+1]-xs[i+1]*ys[i];
  return Math.abs(area)/2;
}
function bboxForCircle(lat: number, lon: number, radiusKm = 1) {
  const dLat = radiusKm / 111.32;
  const dLon = radiusKm / (111.32 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return [lon - dLon, lat - dLat, lon + dLon, lat + dLat];
}

function readMean(json: any): number | undefined {
  const means: number[] = [];
  const visit = (value: any) => {
    if (!value || typeof value !== "object") return;
    if (typeof value.mean === "number" && Number.isFinite(value.mean)) means.push(value.mean);
    for (const child of Object.values(value)) visit(child);
  };
  visit(json?.properties?.statistics ?? json?.statistics ?? json);
  return means.length ? means[0] : undefined;
}

async function getIndex(itemId: string, polygon: any, expression: string, assets: string[]) {
  const url = new URL(`${DATA}/item/statistics`);
  url.searchParams.set("collection", "sentinel-2-l2a");
  url.searchParams.set("item", itemId);
  url.searchParams.set("expression", expression);
  url.searchParams.set("asset_as_band", "true");
  url.searchParams.set("max_size", "1024");
  // Explicitly mask zero-valued pixels: newer Sentinel-2 COGs may not carry a nodata tag.
  url.searchParams.set("nodata", "0");
  url.searchParams.set("p", "2");
  for (const asset of assets) url.searchParams.append("assets", asset);
  const feature = { type: "Feature", properties: {}, geometry: polygon };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({ geojson: feature }),
      cache: "no-store",
      signal: AbortSignal.timeout(14000)
    });
    if (!response.ok) return { value: undefined, httpStatus: response.status };
    const json = await response.json();
    return { value: readMean(json), httpStatus: response.status };
  } catch {
    return { value: undefined, httpStatus: 0 };
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ status: "unavailable", message: "Enter valid WGS84 latitude and longitude." }, { status: 400 });
  }

  const now = new Date();
  const start = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000);
  const suppliedGeometry = body?.geometry;
  const geometryPoints = suppliedGeometry?.type === "Polygon" ? suppliedGeometry.coordinates?.[0] : null;
  const validGeometry = Array.isArray(geometryPoints) && geometryPoints.length >= 4 &&
    geometryPoints.every((point: any) => Array.isArray(point) && point.length >= 2 &&
      Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1])) &&
      Math.abs(Number(point[0])) <= 180 && Math.abs(Number(point[1])) <= 90);
  const intersects = validGeometry ? suppliedGeometry : circlePolygon(latitude, longitude, 1);
  const bbox = validGeometry ? polygonBbox(intersects) : bboxForCircle(latitude, longitude, 1);
  if (!bbox) return NextResponse.json({ status: "unavailable", message: "Selected map area is invalid. Please draw the area again." }, { status: 400 });
  const areaSqKm = validGeometry ? polygonAreaKm2(intersects) : Math.PI;

  try {
    const searchResponse = await fetch(STAC, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects,
        datetime: `${start.toISOString()}/${now.toISOString()}`,
        query: { "eo:cloud_cover": { lte: 80 } },
        sortby: [{ field: "properties.datetime", direction: "desc" }],
        limit: 40
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(18000)
    });
    if (!searchResponse.ok) {
      return NextResponse.json({ status: "unavailable", message: `Public Sentinel-2 catalogue returned HTTP ${searchResponse.status}. No index values were reported.` }, { status: 502 });
    }
    const catalog = await searchResponse.json();
    const features = Array.isArray(catalog.features) ? catalog.features : [];
    if (!features.length) {
      return NextResponse.json({ status: "unavailable", message: "No Sentinel-2 L2A observations were found over this 1 km radius in the last 120 days." });
    }

    // Prefer clearer scenes, but retain recent partly-cloudy scenes if needed for a useful date series.
    const withCloud = features.filter((item: any) => typeof item.properties?.["eo:cloud_cover"] === "number");
    const clear = withCloud.filter((item: any) => item.properties["eo:cloud_cover"] <= 40);
    const moderate = withCloud.filter((item: any) => item.properties["eo:cloud_cover"] > 40 && item.properties["eo:cloud_cover"] <= 70);
    const selected = [...clear, ...moderate, ...features.filter((item: any) => !withCloud.includes(item))].slice(0, 5);
    const observations = await Promise.all(selected.map(async (item: any) => {
      const itemId = String(item.id);
      const [ndvi, ndwi] = await Promise.all([
        getIndex(itemId, intersects, "(B08-B04)/(B08+B04)", ["B08", "B04"]),
        getIndex(itemId, intersects, "(B03-B08)/(B03+B08)", ["B03", "B08"])
      ]);
      return {
        sceneId: itemId,
        date: item.properties?.datetime ?? item.properties?.["start_datetime"] ?? null,
        cloudCover: typeof item.properties?.["eo:cloud_cover"] === "number" ? item.properties["eo:cloud_cover"] : undefined,
        ndviMean: ndvi.value,
        ndwiMean: ndwi.value,
        ndviHttpStatus: ndvi.httpStatus,
        ndwiHttpStatus: ndwi.httpStatus
      };
    }));
    observations.sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));

    const latestImageItem = selected[0];
    const previewUrl = new URL(`${DATA}/item/preview.png`);
    previewUrl.searchParams.set("collection", "sentinel-2-l2a");
    previewUrl.searchParams.set("item", String(latestImageItem.id));
    previewUrl.searchParams.set("assets", "visual");
    previewUrl.searchParams.set("asset_bidx", "visual|1,2,3");
    previewUrl.searchParams.set("bbox", bbox.join(","));
    previewUrl.searchParams.set("width", "900");
    previewUrl.searchParams.set("height", "650");
    previewUrl.searchParams.set("format", "png");

    let imageDataUrl: string | undefined;
    const imageResponse = await fetch(previewUrl, { cache: "no-store", signal: AbortSignal.timeout(16000) }).catch(() => null);
    if (imageResponse?.ok && (imageResponse.headers.get("content-type") || "").includes("image")) {
      const bytes = Buffer.from(await imageResponse.arrayBuffer());
      imageDataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    }

    const latestNdvi = observations.find((item) => Number.isFinite(item.ndviMean))?.ndviMean;
    const latestNdwi = observations.find((item) => Number.isFinite(item.ndwiMean))?.ndwiMean;
    const hasAnyIndices = observations.some((item) => Number.isFinite(item.ndviMean) || Number.isFinite(item.ndwiMean));
    const completeCount = observations.filter((item) => Number.isFinite(item.ndviMean) && Number.isFinite(item.ndwiMean)).length;
    const imageAvailable = Boolean(imageDataUrl);
    const message = hasAnyIndices
      ? `Real Sentinel-2 observations processed for the 1 km radius. ${completeCount} date(s) have both NDVI and NDWI; other missing readings are left blank. Values are area averages, not cadastral parcel measurements.`
      : "Sentinel-2 scenes were found, but the public raster statistics service did not return usable NDVI/NDWI means. No values have been fabricated.";
    return NextResponse.json({
      status: hasAnyIndices && imageAvailable ? "ready" : hasAnyIndices || imageAvailable ? "partial" : "unavailable",
      message,
      ndviMean: latestNdvi,
      ndwiMean: latestNdwi,
      observations,
      imageDataUrl,
      sceneId: latestImageItem.id,
      observationDate: latestImageItem.properties?.datetime ?? latestImageItem.properties?.["start_datetime"] ?? null,
      cloudCover: typeof latestImageItem.properties?.["eo:cloud_cover"] === "number" ? latestImageItem.properties["eo:cloud_cover"] : undefined,
      source: "Microsoft Planetary Computer public STAC + Sentinel-2 L2A",
      areaRadiusKm: validGeometry ? undefined : 1,
      areaSqKm,
      geometry: intersects,
      bbox,
      observationCount: observations.length
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Public Sentinel-2 catalogue or raster request timed out. Please retry."
      : "The public Sentinel-2 catalogue or raster service is temporarily unavailable. No satellite-derived values are available.";
    return NextResponse.json({ status: "unavailable", message }, { status: 502 });
  }
}
