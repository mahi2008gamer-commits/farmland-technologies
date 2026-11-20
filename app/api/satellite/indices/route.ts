import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const TOKEN_URL = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const STATS_URL = "https://sh.dataspace.copernicus.eu/api/v1/statistics";

const EVALSCRIPT = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03", "B04", "B08", "dataMask"] }],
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
  const ndvi = ndviDenominator === 0 ? 0 : (s.B08 - s.B04) / ndviDenominator;
  const ndwi = ndwiDenominator === 0 ? 0 : (s.B03 - s.B08) / ndwiDenominator;
  return { ndvi: [ndvi], ndwi: [ndwi], dataMask: [s.dataMask] };
}`;

function validDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const start = body.startDate;
    const end = body.endDate;

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return NextResponse.json({ error: "Enter valid latitude and longitude coordinates." }, { status: 400 });
    }
    if (!validDate(start) || !validDate(end) || start > end) {
      return NextResponse.json({ error: "Choose a valid date range in YYYY-MM-DD format." }, { status: 400 });
    }
    const days = Math.ceil((Date.parse(end) - Date.parse(start)) / 86400000);
    if (days < 1 || days > 730) {
      return NextResponse.json({ error: "Choose a date range between 2 days and 2 years." }, { status: 400 });
    }

    const clientId = process.env.COPERNICUS_CLIENT_ID;
    const clientSecret = process.env.COPERNICUS_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return NextResponse.json({
        code: "COPERNICUS_CREDENTIALS_REQUIRED",
        error: "Copernicus processing credentials are not configured on the server. Add COPERNICUS_CLIENT_ID and COPERNICUS_CLIENT_SECRET in Vercel Preview environment variables."
      }, { status: 503 });
    }

    const tokenResponse = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    });
    if (!tokenResponse.ok) {
      return NextResponse.json({ error: "Copernicus authentication failed. Check the server-side OAuth client credentials and permissions." }, { status: 502 });
    }
    const tokenData = await tokenResponse.json();
    if (typeof tokenData.access_token !== "string") {
      return NextResponse.json({ error: "Copernicus did not return an access token." }, { status: 502 });
    }

    // This is a small coordinate context window, not a cadastral parcel polygon.
    const halfWidth = 0.001;
    const bbox = [longitude - halfWidth, latitude - halfWidth, longitude + halfWidth, latitude + halfWidth];
    const statsRequest = {
      input: {
        bounds: {
          bbox,
          properties: { crs: "http://www.opengis.net/def/crs/OGC/1.3/CRS84" }
        },
        data: [{
          type: "sentinel-2-l2a",
          dataFilter: { maxCloudCoverage: 30, mosaickingOrder: "leastCC" }
        }]
      },
      aggregation: {
        timeRange: { from: start + "T00:00:00Z", to: end + "T23:59:59Z" },
        aggregationInterval: { of: "P30D" },
        lastIntervalBehavior: "SHORTEN",
        evalscript: EVALSCRIPT,
        resx: 10,
        resy: 10
      }
    };

    const statsResponse = await fetch(STATS_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + tokenData.access_token, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(statsRequest),
      cache: "no-store",
      signal: AbortSignal.timeout(60000)
    });
    const statsPayload = await statsResponse.json();
    if (!statsResponse.ok) {
      const message = typeof statsPayload?.error?.message === "string" ? statsPayload.error.message : "Copernicus Statistical API returned " + statsResponse.status;
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const series = (statsPayload.data || []).map((entry: any) => {
      const ndvi = entry.outputs?.ndvi?.bands?.B0?.stats;
      const ndwi = entry.outputs?.ndwi?.bands?.B0?.stats;
      return {
        from: entry.interval?.from,
        to: entry.interval?.to,
        ndviMean: typeof ndvi?.mean === "number" ? ndvi.mean : null,
        ndwiMean: typeof ndwi?.mean === "number" ? ndwi.mean : null,
        sampleCount: Math.min(ndvi?.sampleCount ?? 0, ndwi?.sampleCount ?? 0),
        noDataCount: Math.max(ndvi?.noDataCount ?? 0, ndwi?.noDataCount ?? 0)
      };
    }).filter((item: any) => item.ndviMean !== null && item.ndwiMean !== null && item.sampleCount > 0);

    if (!series.length) {
      return NextResponse.json({
        status: "NO_VALID_PIXELS",
        error: "No valid cloud-filtered Sentinel-2 pixels were returned for this coordinate and date range. Try a wider date range or another nearby point.",
        series: [],
        source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A Statistical API"
      });
    }

    return NextResponse.json({
      status: "OK",
      series,
      latest: series[series.length - 1],
      searched: { latitude, longitude, bbox, startDate: start, endDate: end, spatialResolutionMetres: 10 },
      indexDefinitions: {
        ndvi: "(B08 NIR − B04 Red) / (B08 NIR + B04 Red)",
        ndwi: "(B03 Green − B08 NIR) / (B03 Green + B08 NIR)"
      },
      source: "Copernicus Data Space Ecosystem · Sentinel-2 L2A Statistical API",
      caveat: "These are 30-day mean pixel statistics for the coordinate context window, not a cadastral parcel assessment. A verified parcel polygon is required for parcel-level results."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown processing error";
    return NextResponse.json({ error: "Satellite index processing failed: " + message }, { status: 502 });
  }
}
