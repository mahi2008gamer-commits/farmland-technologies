import { NextResponse } from "next/server";

const STAC_SEARCH = "https://stac.dataspace.copernicus.eu/v1/search";
const CDSE_TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const CDSE_STATS_URL = "https://sh.dataspace.copernicus.eu/statistics/v1";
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

function validPolygon(value: any): value is PolygonGeometry {
  const points = value?.type === "Polygon" ? value.coordinates?.[0] : undefined;
  return Array.isArray(points) && points.length >= 4 && points.every((point: any) =>
    Array.isArray(point) && point.length >= 2 &&
    Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1]))) &&
    points.every((point: number[]) => Math.abs(Number(point[0])) <= 180 && Math.abs(Number(point[1])) <= 90);
}

async function getAccessToken() {
  const clientId = process.env.CDSE_CLIENT_ID;
  const clientSecret = process.env.CDSE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("CDSE_CREDENTIALS_MISSING");
  }
  const response = await fetch(CDSE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("CDSE_AUTH_HTTP_" + response.status);
  const payload = await response.json();
  if (typeof payload.access_token !== "string") throw new Error("CDSE_AUTH_INVALID_RESPONSE");
  return payload.access_token as string;
}

const INDEX_EVALSCRIPT = `//VERSION=3
function setup() {
  return {
    input: [{
      bands: ["B03", "B04", "B08", "SCL", "dataMask"]
    }],
    output: [
      { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
      { id: "ndwi", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(sample) {
  // Exclude no-data, cloud shadow, clouds, cirrus and snow/ice classes.
  const cloudyOrInvalid = [0, 3, 8, 9, 10, 11].includes(sample.SCL);
  const mask = sample.dataMask === 1 && !cloudyOrInvalid ? 1 : 0;
  const ndviDenominator = sample.B08 + sample.B04;
  const ndwiDenominator = sample.B03 + sample.B08;
  const ndvi = Math.abs(ndviDenominator) > 0.000001
    ? (sample.B08 - sample.B04) / ndviDenominator : 0;
  const ndwi = Math.abs(ndwiDenominator) > 0.000001
    ? (sample.B03 - sample.B08) / ndwiDenominator : 0;
  return {
    ndvi: [ndvi],
    ndwi: [ndwi],
    dataMask: [mask]
  };
}`;

function readMean(payload: any, outputId: "ndvi" | "ndwi") {
  const entries = Array.isArray(payload?.data) ? payload.data : [];
  for (const entry of entries) {
    const bands = entry?.outputs?.[outputId]?.bands;
    if (!bands || typeof bands !== "object") continue;
    for (const band of Object.values(bands) as any[]) {
      const mean = band?.stats?.mean ?? band?.statistics?.mean;
      if (typeof mean === "number" && Number.isFinite(mean)) {
        return {
          mean,
          sampleCount: typeof band?.stats?.sampleCount === "number" ? band.stats.sampleCount : undefined
        };
      }
    }
  }
  return undefined;
}

async function getParcelIndices(token: string, geometry: PolygonGeometry, date: string) {
  const from = new Date(date + "T00:00:00.000Z");
  const to = new Date(from.getTime() + 24 * 60 * 60 * 1000);
  const timeRange = { from: from.toISOString(), to: to.toISOString() };
  const response = await fetch(CDSE_STATS_URL, {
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
          dataFilter: { timeRange, maxCloudCoverage: 80, mosaickingOrder: "mostRecent" }
        }]
      },
      aggregation: {
        timeRange,
        aggregationInterval: { of: "P1D" },
        evalscript: INDEX_EVALSCRIPT,
        resx: 10,
        resy: 10
      }
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(18000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error("CDSE_STATS_HTTP_" + response.status + (detail ? ": " + detail.slice(0, 300) : ""));
  }
  const payload = await response.json();
  const ndvi = readMean(payload, "ndvi");
  const ndwi = readMean(payload, "ndwi");
  return {
    ndviMean: ndvi?.mean,
    ndwiMean: ndwi?.mean,
    validPixelCount: ndvi?.sampleCount ?? ndwi?.sampleCount
  };
}

type ParcelObservation = {
  sceneId: string;
  date: string;
  cloudCover?: number;
  ndviMean?: number;
  ndwiMean?: number;
  validPixelCount?: number;
  indexError?: string;
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ status: "unavailable", message: "Enter valid WGS84 latitude and longitude." }, { status: 400 });
  }

  const geometry = body?.geometry;
  if (!validPolygon(geometry)) {
    return NextResponse.json({
      status: "unavailable",
      message: "Select a valid parcel outline on the map before requesting satellite observations."
    }, { status: 400 });
  }

  const bbox = polygonBbox(geometry);
  if (!bbox) {
    return NextResponse.json({ status: "unavailable", message: "The selected map area could not be interpreted. Please draw it again." }, { status: 400 });
  }

  const now = new Date();
  const start = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  try {
    const catalogResponse = await fetch(STAC_SEARCH, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects: geometry,
        datetime: start.toISOString() + "/" + now.toISOString(),
        query: { "eo:cloud_cover": { lte: 80 } },
        sortby: [{ field: "properties.datetime", direction: "desc" }],
        limit: 60
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(18000)
    });
    if (!catalogResponse.ok) {
      return NextResponse.json({
        status: "unavailable",
        message: "Copernicus Sentinel-2 catalogue returned HTTP " + catalogResponse.status + ". No index values were estimated."
      }, { status: 502 });
    }

    const catalog = await catalogResponse.json();
    const features = Array.isArray(catalog.features) ? catalog.features : [];
    if (!features.length) {
      return NextResponse.json({
        status: "unavailable",
        message: "No Sentinel-2 Level-2A observations were found over this selected area in the last 180 days. Try a different date range or area.",
        source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A",
        areaSqKm: polygonAreaKm2(geometry),
        geometry,
        bbox,
        observations: []
      });
    }

    // Use the five most recent distinct acquisition dates for date-wise parcel statistics.
    const seenDates = new Set<string>();
    const selected: any[] = [];
    for (const feature of features) {
      const acquiredAt = feature.properties?.datetime ?? feature.properties?.start_datetime;
      if (typeof acquiredAt !== "string") continue;
      const date = acquiredAt.slice(0, 10);
      if (!date || seenDates.has(date)) continue;
      seenDates.add(date);
      selected.push({ feature, date, acquiredAt });
      if (selected.length === 5) break;
    }

    const token = await getAccessToken();
    const observations: ParcelObservation[] = await Promise.all(selected.map(async ({ feature, date, acquiredAt }): Promise<ParcelObservation> => {
      try {
        const indices = await getParcelIndices(token, geometry, date);
        return {
          sceneId: String(feature.id ?? "Unknown scene"),
          date: acquiredAt,
          cloudCover: typeof feature.properties?.["eo:cloud_cover"] === "number" ? feature.properties["eo:cloud_cover"] : undefined,
          ...indices
        };
      } catch (error) {
        return {
          sceneId: String(feature.id ?? "Unknown scene"),
          date: acquiredAt,
          cloudCover: typeof feature.properties?.["eo:cloud_cover"] === "number" ? feature.properties["eo:cloud_cover"] : undefined,
          indexError: error instanceof Error ? error.message : "Statistics unavailable"
        };
      }
    }));

    observations.sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));
    const latestNdvi = observations.find((item) => Number.isFinite(item.ndviMean))?.ndviMean;
    const latestNdwi = observations.find((item) => Number.isFinite(item.ndwiMean))?.ndwiMean;
    const hasNdvi = typeof latestNdvi === "number";
    const hasNdwi = typeof latestNdwi === "number";
    const completeCount = observations.filter((item) => Number.isFinite(item.ndviMean) && Number.isFinite(item.ndwiMean)).length;
    const latestFeature = selected[0]?.feature;
    const imageUrl = getPreviewUrl(latestFeature?.assets);
    const hasAnyIndices = hasNdvi || hasNdwi;
    const message = hasAnyIndices
      ? "Real Sentinel-2 L2A raster statistics were calculated over the selected parcel polygon. " + completeCount + " acquisition date(s) returned both indices; missing readings remain blank. Cloud and invalid pixels are masked."
      : "Sentinel-2 scenes were found, but Copernicus Statistical API did not return usable parcel-level NDVI/NDWI means. Check CDSE credentials, service permissions and the returned observation errors. No values were fabricated.";

    return NextResponse.json({
      status: hasNdvi && hasNdwi ? "ready" : hasAnyIndices ? "partial" : "unavailable",
      message,
      ndviMean: latestNdvi,
      ndwiMean: latestNdwi,
      observations,
      imageUrl,
      sceneId: latestFeature?.id,
      observationDate: latestFeature?.properties?.datetime ?? latestFeature?.properties?.start_datetime ?? null,
      cloudCover: typeof latestFeature?.properties?.["eo:cloud_cover"] === "number" ? latestFeature.properties["eo:cloud_cover"] : undefined,
      source: "Copernicus Data Space Sentinel Hub Statistical API · Sentinel-2 L2A",
      areaSqKm: polygonAreaKm2(geometry),
      geometry,
      bbox,
      observationCount: observations.length
    });
  } catch (error) {
    if (error instanceof Error && error.message === "CDSE_CREDENTIALS_MISSING") {
      return NextResponse.json({
        status: "unavailable",
        message: "Copernicus catalogue is reachable, but raster statistics require CDSE_CLIENT_ID and CDSE_CLIENT_SECRET server environment variables. Configure an authorised Copernicus Data Space account to enable NDVI/NDWI processing.",
        source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A",
        areaSqKm: polygonAreaKm2(geometry),
        geometry,
        bbox
      }, { status: 503 });
    }
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Copernicus catalogue or raster statistics request timed out. Please retry."
      : "Copernicus Sentinel-2 raster statistics service is temporarily unavailable. No satellite-derived values are available.";
    return NextResponse.json({ status: "unavailable", message, source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A", areaSqKm: polygonAreaKm2(geometry), geometry, bbox }, { status: 502 });
  }
}