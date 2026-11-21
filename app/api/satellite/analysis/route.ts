import { NextResponse } from "next/server";

const STAC = "https://planetarycomputer.microsoft.com/api/stac/v1/search";
const DATA = "https://planetarycomputer.microsoft.com/api/data/v1";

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
  visit(json);
  return means.length ? means[0] : undefined;
}

async function getIndex(itemId: string, polygon: any, expression: string, assets: string[]) {
  const url = new URL(`${DATA}/item/statistics`);
  url.searchParams.set("collection", "sentinel-2-l2a");
  url.searchParams.set("item", itemId);
  url.searchParams.set("expression", expression);
  url.searchParams.set("asset_as_band", "true");
  url.searchParams.set("max_size", "1024");
  url.searchParams.set("nodata", "0");
  url.searchParams.set("p", "2");
  for (const asset of assets) url.searchParams.append("assets", asset);
  const feature = { type: "Feature", properties: {}, geometry: polygon };
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
    body: JSON.stringify({ geojson: feature }),
    cache: "no-store",
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) return { value: undefined, httpStatus: response.status };
  const json = await response.json();
  return { value: readMean(json), httpStatus: response.status };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ status: "unavailable", message: "Enter valid WGS84 latitude and longitude." }, { status: 400 });
  }

  const now = new Date();
  const start = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  const bbox = bboxForCircle(latitude, longitude, 1);
  const intersects = circlePolygon(latitude, longitude, 1);

  try {
    const searchResponse = await fetch(STAC, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects,
        datetime: `${start.toISOString()}/${now.toISOString()}`,
        query: { "eo:cloud_cover": { lt: 30 } },
        sortby: [{ field: "properties.datetime", direction: "desc" }],
        limit: 20
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000)
    });
    if (!searchResponse.ok) {
      return NextResponse.json({ status: "unavailable", message: `Public Sentinel-2 catalogue returned HTTP ${searchResponse.status}. No index values were reported.` }, { status: 502 });
    }
    const catalog = await searchResponse.json();
    const features = Array.isArray(catalog.features) ? catalog.features : [];
    if (!features.length) {
      return NextResponse.json({ status: "unavailable", message: "No cloud-filtered Sentinel-2 L2A scene was found over the 1 km radius in the last 180 days. Try again later or widen the observation period." });
    }

    const item = features[0];
    const itemId = String(item.id);
    const previewUrl = new URL(`${DATA}/item/preview.png`);
    previewUrl.searchParams.set("collection", "sentinel-2-l2a");
    previewUrl.searchParams.set("item", itemId);
    previewUrl.searchParams.set("assets", "visual");
    previewUrl.searchParams.set("asset_bidx", "visual|1,2,3");
    previewUrl.searchParams.set("bbox", bbox.join(","));
    previewUrl.searchParams.set("width", "900");
    previewUrl.searchParams.set("height", "650");
    previewUrl.searchParams.set("format", "png");

    const [ndvi, ndwi] = await Promise.all([
      getIndex(itemId, intersects, "(B08-B04)/(B08+B04)", ["B08", "B04"]),
      getIndex(itemId, intersects, "(B03-B08)/(B03+B08)", ["B03", "B08"])
    ]);
    const ndviMean = ndvi.value;
    const ndwiMean = ndwi.value;
    const hasIndices = Number.isFinite(ndviMean) && Number.isFinite(ndwiMean);
    const date = item.properties?.datetime ?? item.properties?.["start_datetime"] ?? null;
    const cloudCover = item.properties?.["eo:cloud_cover"];
    const imageResponse = await fetch(previewUrl, { cache: "no-store", signal: AbortSignal.timeout(20000) }).catch(() => null);
    let imageDataUrl: string | undefined;
    if (imageResponse?.ok && (imageResponse.headers.get("content-type") || "").includes("image")) {
      const bytes = Buffer.from(await imageResponse.arrayBuffer());
      imageDataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    }
    const imageAvailable = Boolean(imageDataUrl);
    const message = hasIndices
      ? "NDVI and NDWI were requested from public Sentinel-2 L2A reflectance assets for the 1 km radius area. These are area-level indicators, not a cadastral parcel measurement."
      : "A real Sentinel-2 scene was found, but the public raster statistics endpoint did not return both index means. No values have been fabricated.";
    return NextResponse.json({
      status: hasIndices && imageAvailable ? "ready" : hasIndices || imageAvailable ? "partial" : "unavailable",
      message,
      ...(hasIndices ? { ndviMean, ndwiMean } : {}),
      imageDataUrl,
      sceneId: itemId,
      observationDate: date,
      cloudCover: typeof cloudCover === "number" ? cloudCover : undefined,
      validPixelCount: undefined,
      source: "Microsoft Planetary Computer public STAC + Sentinel-2 L2A",
      areaRadiusKm: 1,
      bbox,
      indexStatus: { ndviHttpStatus: ndvi.httpStatus, ndwiHttpStatus: ndwi.httpStatus }
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Public Sentinel-2 catalogue or raster request timed out. Please retry."
      : "The public Sentinel-2 catalogue or raster service is temporarily unavailable. No satellite-derived values are available.";
    return NextResponse.json({ status: "unavailable", message }, { status: 502 });
  }
}
