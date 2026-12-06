import { NextResponse } from "next/server";\nimport { polygonAreaSqMeters } from "../../../utils/geo";

const STAC_SEARCH = "https://stac.dataspace.copernicus.eu/v1/search";
const TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const STATISTICS_URL = "https://sh.dataspace.copernicus.eu/statistics/v1";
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

async function getCopernicusToken(clientId: string, clientSecret: string) {
  const form = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret
  });
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
    cache: "no-store",
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("Copernicus authentication failed (HTTP " + response.status + "). Check the server-side OAuth credentials.");
  const result = await response.json();
  if (typeof result.access_token !== "string") throw new Error("Copernicus did not return an access token.");
  return result.access_token as string;
}

async function calculateParcelIndices(geometry: PolygonGeometry, from: string, to: string) {
  const clientId = process.env.CDSE_CLIENT_ID;
  const clientSecret = process.env.CDSE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return { configured: false as const };
  }

  const token = await getCopernicusToken(clientId, clientSecret);
  const evalscript = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03", "B04", "B08", "SCL", "dataMask"] }],
    output: [
      { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
      { id: "ndwi", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s) {
  const ndviDenominator = s.B08 + s.B04;
  const ndwiDenominator = s.B03 + s.B08;
  const validScene = s.dataMask === 1 && ![3, 8, 9, 10, 11].includes(s.SCL);
  const validNdvi = validScene && Math.abs(ndviDenominator) > 0.000001;
  const validNdwi = validScene && Math.abs(ndwiDenominator) > 0.000001;
  return {
    ndvi: [validNdvi ? (s.B08 - s.B04) / ndviDenominator : 0],
    ndwi: [validNdwi ? (s.B03 - s.B08) / ndwiDenominator : 0],
    dataMask: [validNdvi && validNdwi ? 1 : 0]
  };
}`;

  const response = await fetch(STATISTICS_URL, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      input: {
        bounds: {
          geometry,
          properties: { crs: "http://www.opengis.net/def/crs/OGC/1.3/CRS84" }
        },
        data: [{
          type: "sentinel-2-l2a",
          dataFilter: { mosaickingOrder: "leastCC" }
        }]
      },
      aggregation: {
        timeRange: { from, to },
        aggregationInterval: { of: "P180D" },
        evalscript,
        resx: 10,
        resy: 10
      }
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(35000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error("Copernicus raster statistics failed (HTTP " + response.status + "). " + detail.slice(0, 300));
  }

  const result = await response.json();
  const interval = Array.isArray(result.data) ? result.data[0] : undefined;
  const ndviStats = interval?.outputs?.ndvi?.bands?.B0?.stats;
  const ndwiStats = interval?.outputs?.ndwi?.bands?.B0?.stats;
  const ndviMean = Number(ndviStats?.mean);
  const ndwiMean = Number(ndwiStats?.mean);
  const validPixelCount = Math.min(Number(ndviStats?.sampleCount) || 0, Number(ndwiStats?.sampleCount) || 0);
  if (result.status !== "OK" || !Number.isFinite(ndviMean) || !Number.isFinite(ndwiMean) || validPixelCount <= 0) {
    return { configured: true as const, available: false as const, message: "Copernicus found no valid clear pixels inside the selected parcel for this period. Try another date range or a larger parcel." };
  }
  return {
    configured: true as const,
    available: true as const,
    ndviMean,
    ndwiMean,
    validPixelCount,
    indexPeriod: { from, to },
    statisticsResolutionM: 10
  };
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
  const from = start.toISOString();
  const to = now.toISOString();

  try {
    const [catalogResponse, indices] = await Promise.all([
      fetch(STAC_SEARCH, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
        body: JSON.stringify({
          collections: ["sentinel-2-l2a"],
          intersects: geometry,
          datetime: from + "/" + to,
          query: { "eo:cloud_cover": { lte: 80 } },
          sortby: [{ field: "properties.datetime", direction: "desc" }],
          limit: 10
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000)
      }),
      calculateParcelIndices(geometry, from, to)
    ]);

    if (!catalogResponse.ok) return NextResponse.json({ status: "unavailable", message: "Copernicus Sentinel-2 catalogue returned HTTP " + catalogResponse.status + ". Please retry later." }, { status: 502 });
    const catalog = await catalogResponse.json();
    const features = Array.isArray(catalog.features) ? catalog.features : [];
    const observations = features.map((item: any) => ({
      sceneId: String(item.id ?? "Unknown scene"),
      date: item.properties?.datetime ?? item.properties?.start_datetime ?? null,
      cloudCover: typeof item.properties?.["eo:cloud_cover"] === "number" ? item.properties["eo:cloud_cover"] : undefined,
      previewUrl: getPreviewUrl(item.assets)
    }));
    const latestObservation = observations[0];

    const indexFields = indices.configured && indices.available
      ? {
          ndviMean: indices.ndviMean,
          ndwiMean: indices.ndwiMean,
          validPixelCount: indices.validPixelCount,
          indexPeriod: indices.indexPeriod,
          statisticsResolutionM: indices.statisticsResolutionM
        }
      : {};

    let message: string;
    let status: "ready" | "partial";
    if (!indices.configured) {
      status = "partial";
      message = "Scene metadata is available, but raster statistics are not configured. Add CDSE_CLIENT_ID and CDSE_CLIENT_SECRET as server-side Vercel environment variables to calculate parcel NDVI/NDWI.";
    } else if (!indices.available) {
      status = "partial";
      message = indices.message;
    } else {
      status = "ready";
      message = "NDVI and NDWI were calculated from Sentinel-2 L2A pixels within the selected parcel polygon only. Cloud, cloud-shadow, cirrus and snow pixels were excluded. Values are the parcel mean at 10 m sampling resolution over the displayed 180-day period.";
    }

    return NextResponse.json({
      status, message, observations,
      imageUrl: latestObservation?.previewUrl,
      sceneId: latestObservation?.sceneId,
      observationDate: latestObservation?.date,
      cloudCover: latestObservation?.cloudCover,
      source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A STAC + Statistical API",
      areaSqKm: polygonAreaKm2(geometry), geometry, bbox,
      observationCount: observations.length,
      ...indexFields
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Copernicus Sentinel-2 processing failed.";
    return NextResponse.json({ status: "unavailable", message: message.slice(0, 500) }, { status: 502 });
  }
}
