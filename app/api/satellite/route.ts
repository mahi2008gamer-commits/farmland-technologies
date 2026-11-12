import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Position = [number, number];
type PolygonGeometry = { type: "Polygon"; coordinates: Position[][] };

const EVALSCRIPT = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03", "B04", "B08", "dataMask"] }],
    output: [
      { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
      { id: "ndwi", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1, sampleType: "UINT8" }
    ]
  };
}
function evaluatePixel(sample) {
  const ndviDenominator = sample.B08 + sample.B04;
  const ndwiDenominator = sample.B03 + sample.B08;
  const ndvi = ndviDenominator === 0 ? 0 : (sample.B08 - sample.B04) / ndviDenominator;
  const ndwi = ndwiDenominator === 0 ? 0 : (sample.B03 - sample.B08) / ndwiDenominator;
  return {
    ndvi: [ndvi],
    ndwi: [ndwi],
    dataMask: [sample.dataMask]
  };
}`;

function isValidPolygon(value: unknown): value is PolygonGeometry {
  if (!value || typeof value !== "object") return false;
  const geometry = value as Partial<PolygonGeometry>;
  if (geometry.type !== "Polygon" || !Array.isArray(geometry.coordinates)) return false;
  const ring = geometry.coordinates[0];
  if (!Array.isArray(ring) || ring.length < 4 || ring.length > 501) return false;
  if (!ring.every((point) =>
    Array.isArray(point) &&
    point.length >= 2 &&
    Number.isFinite(point[0]) &&
    Number.isFinite(point[1]) &&
    point[0] >= -180 && point[0] <= 180 &&
    point[1] >= -90 && point[1] <= 90
  )) return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) return false;

  // Keep public requests bounded to parcel-scale areas and avoid oversized jobs.
  const longitudes = ring.map((point) => point[0]);
  const latitudes = ring.map((point) => point[1]);
  const longitudeSpan = Math.max(...longitudes) - Math.min(...longitudes);
  const latitudeSpan = Math.max(...latitudes) - Math.min(...latitudes);
  const middleLatitude = (Math.max(...latitudes) + Math.min(...latitudes)) / 2;
  const approximateAreaKm2 =
    longitudeSpan * 111.32 * Math.cos((middleLatitude * Math.PI) / 180) *
    latitudeSpan * 111.32;
  return longitudeSpan <= 2 && latitudeSpan <= 2 && approximateAreaKm2 <= 100;
}

function meanFromOutput(output: any): number | null {
  const bands = output?.bands;
  if (!bands || typeof bands !== "object") return null;
  const firstBand = Object.values(bands)[0] as any;
  const mean = firstBand?.stats?.mean;
  return typeof mean === "number" && Number.isFinite(mean) ? mean : null;
}

export async function POST(request: Request) {
  const clientId = process.env.CDSE_CLIENT_ID;
  const clientSecret = process.env.CDSE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.json({
      mode: "not_configured",
      message: "Satellite provider credentials are not configured. Add the Copernicus Data Space OAuth client ID and secret to the deployment environment."
    }, { status: 503 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const { geometry, from, to } = body ?? {};
  if (!isValidPolygon(geometry)) {
    return NextResponse.json({
      error: "Provide a valid GeoJSON Polygon with a closed outer ring and longitude/latitude coordinates."
    }, { status: 400 });
  }

  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (!from || !to || Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    return NextResponse.json({ error: "Provide valid start and end dates." }, { status: 400 });
  }
  const rangeDays = (toDate.getTime() - fromDate.getTime()) / 86400000;
  if (rangeDays < 1 || rangeDays > 366 || toDate.getTime() > Date.now() + 86400000) {
    return NextResponse.json({
      error: "Choose a date range between 1 and 366 days, ending no later than tomorrow."
    }, { status: 400 });
  }

  try {
    const tokenResponse = await fetch(
      "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: clientId,
          client_secret: clientSecret
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000)
      }
    );
    if (!tokenResponse.ok) {
      return NextResponse.json({
        error: "Satellite provider authentication failed. Check the configured credentials and account permissions."
      }, { status: 502 });
    }
    const tokenData = await tokenResponse.json();
    if (typeof tokenData.access_token !== "string") {
      return NextResponse.json({ error: "Satellite provider did not return an access token." }, { status: 502 });
    }

    const statisticsResponse = await fetch("https://sh.dataspace.copernicus.eu/statistics/v1", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        input: {
          bounds: { geometry },
          data: [{
            type: "sentinel-2-l2a",
            dataFilter: {
              timeRange: {
                from: `${from}T00:00:00Z`,
                to: `${to}T23:59:59Z`
              },
              maxCloudCoverage: 35,
              mosaickingOrder: "leastCC"
            }
          }]
        },
        aggregation: {
          timeRange: {
            from: `${from}T00:00:00Z`,
            to: `${to}T23:59:59Z`
          },
          aggregationInterval: { of: "P30D", lastIntervalBehavior: "SHORTEN" },
          resx: 10,
          resy: 10,
          evalscript: EVALSCRIPT
        }
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000)
    });

    const result = await statisticsResponse.json().catch(() => ({}));
    if (!statisticsResponse.ok) {
      const providerMessage = typeof result?.error?.message === "string"
        ? result.error.message
        : "The satellite provider could not process this parcel and date range.";
      return NextResponse.json({ error: providerMessage }, { status: 502 });
    }

    const observations = Array.isArray(result.data) ? result.data.map((entry: any) => {
      const ndviOutput = entry?.outputs?.ndvi;
      const ndwiOutput = entry?.outputs?.ndwi;
      return {
        from: entry?.interval?.from ?? null,
        to: entry?.interval?.to ?? null,
        ndviMean: meanFromOutput(ndviOutput),
        ndwiMean: meanFromOutput(ndwiOutput),
        validPixels: (() => {
          const stats = (Object.values(ndviOutput?.bands ?? {})[0] as any)?.stats;
          return typeof stats?.sampleCount === "number" && typeof stats?.noDataCount === "number"
            ? Math.max(0, stats.sampleCount - stats.noDataCount)
            : null;
        })()
      };
    }) : [];

    return NextResponse.json({
      mode: "live",
      provider: "Copernicus Data Space",
      collection: "Sentinel-2 L2A",
      cloudCoverageLimit: 35,
      geometryPixelCount: result.geometryPixelCount ?? null,
      observations,
      message: observations.length
        ? "Satellite statistics returned for the supplied parcel geometry."
        : "No usable satellite observations were returned for this parcel and date range."
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({
      error: timedOut
        ? "The satellite request timed out. Try a smaller parcel or shorter date range."
        : "The satellite service is temporarily unavailable. Please try again."
    }, { status: 502 });
  }
}
