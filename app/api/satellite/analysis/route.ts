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
  const candidates = [
    json?.statistics?.expression?.mean,
    json?.statistics?.mean,
    json?.expression?.mean,
    json?.mean,
    ...Object.values(json?.assets ?? {}).map((x: any) => x?.statistics?.mean ?? x?.mean)
  ];
  const found = candidates.find((x) => typeof x === "number" && Number.isFinite(x));
  return typeof found === "number" ? found : undefined;
}

async function getIndex(itemId: string, bbox: number[], expression: string, assets: string[]) {
  const url = new URL(`${DATA}/item/statistics`);
  url.searchParams.set("collection", "sentinel-2-l2a");
  url.searchParams.set("item", itemId);
  url.searchParams.set("bbox", bbox.join(","));
  url.searchParams.set("expression", expression);
  for (const asset of assets) url.searchParams.append("assets", asset);
  url.searchParams.set("max_size", "512");
  url.searchParams.set("p", "2,50,98");
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(25000) });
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
      getIndex(itemId, bbox, "(B08-B04)/(B08+B04)", ["B08", "B04"]),
      getIndex(itemId, bbox, "(B03-B08)/(B03+B08)", ["B03", "B08"])
    ]);
    const ndviMean = ndvi.value;
    const ndwiMean = ndwi.value;
    const hasIndices = Number.isFinite(ndviMean) && Number.isFinite(ndwiMean);
    const date = item.properties?.datetime ?? item.properties?.["start_datetime"] ?? null;
    const cloudCover = item.properties?.["eo:cloud_cover"];
    const imageResponse = await fetch(previewUrl, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(15000) }).catch(() => null);
    const imageAvailable = Boolean(imageResponse?.ok);
    const message = hasIndices
      ? "NDVI and NDWI were requested from public Sentinel-2 L2A reflectance assets for the 1 km radius area. These are area-level indicators, not a cadastral parcel measurement."
      : "A real Sentinel-2 scene was found, but the public raster statistics endpoint did not return both index means. No values have been fabricated.";
    return NextResponse.json({
      status: hasIndices && imageAvailable ? "ready" : hasIndices || imageAvailable ? "partial" : "unavailable",
      message,
      ...(hasIndices ? { ndviMean, ndwiMean } : {}),
      imageUrl: imageAvailable ? previewUrl.toString() : undefined,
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
