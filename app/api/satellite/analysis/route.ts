import { NextResponse } from "next/server";

const TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process";
const STATS_URL = "https://sh.dataspace.copernicus.eu/api/v1/statistics";

function findBandMeans(value: any, results: number[] = []): number[] {
  if (!value || typeof value !== "object") return results;
  if (value.stats && typeof value.stats.mean === "number") results.push(value.stats.mean);
  for (const child of Object.values(value)) findBandMeans(child, results);
  return results;
}

function findPixelCount(value: any): number {
  if (!value || typeof value !== "object") return 0;
  if (typeof value.sampleCount === "number") return value.sampleCount;
  return Object.values(value).reduce<number>((sum, child) => sum + findPixelCount(child), 0);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ status: "unavailable", message: "Enter valid WGS84 latitude and longitude values." }, { status: 400 });
  }

  const clientId = process.env.COPERNICUS_CLIENT_ID;
  const clientSecret = process.env.COPERNICUS_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.json({
      status: "unavailable",
      message: "Copernicus Data Space credentials are not configured for this deployment. NDVI, NDWI and satellite imagery have not been measured."
    }, { status: 424 });
  }

  const now = new Date();
  const from = new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000);
  const timeRange = { from: from.toISOString(), to: now.toISOString() };
  const halfSize = 0.005;
  const bbox = [longitude - halfSize, latitude - halfSize, longitude + halfSize, latitude + halfSize];

  try {
    const tokenResponse = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret
      }),
      cache: "no-store"
    });
    if (!tokenResponse.ok) {
      return NextResponse.json({ status: "unavailable", message: "Copernicus authentication failed. Check the Preview environment credentials." }, { status: 502 });
    }
    const { access_token } = await tokenResponse.json();

    const evalscript = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03", "B04", "B08", "dataMask"], units: "REFLECTANCE" }],
    output: [{ id: "indices", bands: 2, sampleType: "FLOAT32" }, { id: "dataMask", bands: 1, sampleType: "UINT8" }]
  };
}
function evaluatePixel(s) {
  if (s.dataMask === 0) return { indices: [0, 0], dataMask: [0] };
  const ndviDenominator = s.B08 + s.B04;
  const ndwiDenominator = s.B03 + s.B08;
  const ndvi = ndviDenominator === 0 ? NaN : (s.B08 - s.B04) / ndviDenominator;
  const ndwi = ndwiDenominator === 0 ? NaN : (s.B03 - s.B08) / ndwiDenominator;
  return { indices: [ndvi, ndwi], dataMask: [s.dataMask] };
}`;

    const statsResponse = await fetch(STATS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        input: {
          bounds: { bbox, properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" } },
          data: [{ type: "sentinel-2-l2a", dataFilter: { timeRange, maxCloudCoverage: 35, mosaickingOrder: "leastCC" } }]
        },
        aggregation: { timeRange, aggregationInterval: { of: "P1D" }, resx: 10, resy: 10, evalscript },
        calculations: { default: { statistics: { default: { percentiles: { k: [5, 50, 95] } } } } }
      }),
      cache: "no-store"
    });

    let ndviMean: number | undefined;
    let ndwiMean: number | undefined;
    let validPixelCount = 0;
    let observationDate: string | undefined;
    let statsMessage = "Sentinel-2 statistics were not returned for this coordinate window.";
    if (statsResponse.ok) {
      const stats = await statsResponse.json();
      const data = Array.isArray(stats.data) ? stats.data : [];
      const daily = data.map((item: any) => {
        const means = findBandMeans(item.outputs?.indices ?? item.outputs ?? {});
        const pixels = findPixelCount(item.outputs?.indices ?? item.outputs ?? {});
        return { ndvi: means[0], ndwi: means[1], pixels, date: item.interval?.to };
      }).filter((item: any) => Number.isFinite(item.ndvi) && Number.isFinite(item.ndwi));
      if (daily.length) {
        const weights = daily.map((item: any) => Math.max(item.pixels, 1));
        const totalWeight = weights.reduce((a: number, b: number) => a + b, 0);
        ndviMean = daily.reduce((sum: number, item: any, i: number) => sum + item.ndvi * weights[i], 0) / totalWeight;
        ndwiMean = daily.reduce((sum: number, item: any, i: number) => sum + item.ndwi * weights[i], 0) / totalWeight;
        validPixelCount = daily.reduce((sum: number, item: any) => sum + item.pixels, 0);
        observationDate = daily.map((item: any) => item.date).filter(Boolean).sort().at(-1);
        statsMessage = "Calculated from Sentinel-2 L2A reflectance bands over a 1 km coordinate-centred window. This is not parcel-boundary analysis.";
      }
    } else {
      statsMessage = `Sentinel-2 Statistical API returned HTTP ${statsResponse.status}; index values are not available.`;
    }

    const imageEvalscript = `//VERSION=3
function setup() {
  return { input: [{ bands: ["B04", "B03", "B02", "dataMask"] }], output: { bands: 4, sampleType: "AUTO" } };
}
function evaluatePixel(s) {
  if (s.dataMask === 0) return [0, 0, 0, 0];
  return [2.5 * s.B04, 2.5 * s.B03, 2.5 * s.B02, 1];
}`;
    let imageDataUrl: string | undefined;
    const imageResponse = await fetch(PROCESS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json", Accept: "image/png" },
      body: JSON.stringify({
        input: {
          bounds: { bbox, properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" } },
          data: [{ type: "sentinel-2-l2a", dataFilter: { timeRange, maxCloudCoverage: 35, mosaickingOrder: "leastCC" } }]
        },
        output: { width: 640, height: 480, responses: [{ identifier: "default", format: { type: "image/png" } }] },
        evalscript: imageEvalscript
      }),
      cache: "no-store"
    });
    if (imageResponse.ok) {
      const bytes = Buffer.from(await imageResponse.arrayBuffer());
      imageDataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    }

    const hasIndices = Number.isFinite(ndviMean) && Number.isFinite(ndwiMean);
    const hasImage = Boolean(imageDataUrl);
    return NextResponse.json({
      status: hasIndices && hasImage ? "ready" : hasIndices || hasImage ? "partial" : "unavailable",
      message: hasIndices ? statsMessage : `${statsMessage} ${hasImage ? "Satellite image is available." : "Satellite image could not be retrieved."}`,
      ...(hasIndices ? { ndviMean, ndwiMean, validPixelCount, observationDate } : {}),
      ...(imageDataUrl ? { imageDataUrl } : {}),
      source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A",
      bbox
    });
  } catch {
    return NextResponse.json({ status: "unavailable", message: "Copernicus processing failed. No satellite-derived values are available for this request." }, { status: 502 });
  }
}
