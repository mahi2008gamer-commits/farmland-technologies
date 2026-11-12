import { NextResponse } from "next/server";
import { fromUrl } from "geotiff";
import proj4 from "proj4";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Position = [number, number];
type PolygonGeometry = { type: "Polygon"; coordinates: Position[][] };
type StacItem = {
  id: string;
  properties?: { datetime?: string; "eo:cloud_cover"?: number; "proj:epsg"?: number };
  assets?: Record<string, { href?: string }>;
};

const STAC_URL = "https://earth-search.aws.element84.com/v1/search";
const MAX_SCENES = 8;
const MAX_PIXELS = 250_000;

function isValidPolygon(value: unknown): value is PolygonGeometry {
  if (!value || typeof value !== "object") return false;
  const geometry = value as Partial<PolygonGeometry>;
  if (geometry.type !== "Polygon" || !Array.isArray(geometry.coordinates)) return false;
  const ring = geometry.coordinates[0];
  if (!Array.isArray(ring) || ring.length < 4 || ring.length > 501) return false;
  if (!ring.every((point) =>
    Array.isArray(point) && point.length >= 2 &&
    Number.isFinite(point[0]) && Number.isFinite(point[1]) &&
    point[0] >= -180 && point[0] <= 180 && point[1] >= -90 && point[1] <= 90
  )) return false;
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) return false;
  const lons = ring.map((p) => p[0]);
  const lats = ring.map((p) => p[1]);
  const lonSpan = Math.max(...lons) - Math.min(...lons);
  const latSpan = Math.max(...lats) - Math.min(...lats);
  const midLat = (Math.max(...lats) + Math.min(...lats)) / 2;
  const areaKm2 = lonSpan * 111.32 * Math.cos(midLat * Math.PI / 180) * latSpan * 111.32;
  return lonSpan <= 2 && latSpan <= 2 && areaKm2 > 0 && areaKm2 <= 100;
}

function pointInRing(x: number, y: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const crosses = (yi > y) !== (yj > y) &&
      x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function publicCogUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "sentinel-cogs.s3.us-west-2.amazonaws.com"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

async function readBand(url: string, window: [number, number, number, number]) {
  const tiff = await fromUrl(url);
  const image = await tiff.getImage();
  const raster = await image.readRasters({ window, interleave: true });
  return { image, raster: raster as unknown as ArrayLike<number> };
}

async function calculateScene(item: StacItem, geometry: PolygonGeometry) {
  const epsg = item.properties?.["proj:epsg"];
  if (typeof epsg !== "number" || epsg < 2000 || epsg > 40000) {
    throw new Error("Scene is missing a supported projected coordinate reference system.");
  }

  const redUrl = publicCogUrl(item.assets?.red?.href);
  const greenUrl = publicCogUrl(item.assets?.green?.href);
  const nirUrl = publicCogUrl(item.assets?.nir?.href);
  if (!redUrl || !greenUrl || !nirUrl) {
    throw new Error("A scene is missing public Sentinel-2 band assets.");
  }

  const projectedRing = geometry.coordinates[0].map(([lon, lat]) =>
    proj4("EPSG:4326", `EPSG:${epsg}`, [lon, lat])
  );
  const redTiff = await fromUrl(redUrl);
  const redImage = await redTiff.getImage();
  const [originX, originY] = redImage.getOrigin();
  const [resolutionX, resolutionY] = redImage.getResolution();
  const width = redImage.getWidth();
  const height = redImage.getHeight();

  const xs = projectedRing.map((p) => (p[0] - originX) / resolutionX);
  const ys = projectedRing.map((p) => (p[1] - originY) / resolutionY);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const x1 = Math.min(width, Math.ceil(Math.max(...xs)));
  const y1 = Math.min(height, Math.ceil(Math.max(...ys)));
  const pixelWidth = x1 - x0;
  const pixelHeight = y1 - y0;
  if (pixelWidth <= 0 || pixelHeight <= 0) return null;
  if (pixelWidth * pixelHeight > MAX_PIXELS) {
    throw new Error("This parcel window is too large for one request. Use a smaller parcel boundary.");
  }

  const window: [number, number, number, number] = [x0, y0, x1, y1];
  const [red, green, nir] = await Promise.all([
    redImage.readRasters({ window, interleave: true }),
    readBand(greenUrl, window).then((v) => v.raster),
    readBand(nirUrl, window).then((v) => v.raster)
  ]);

  let ndviSum = 0, ndwiSum = 0, validPixels = 0;
  for (let row = 0; row < pixelHeight; row++) {
    for (let col = 0; col < pixelWidth; col++) {
      const projectedX = originX + (x0 + col + 0.5) * resolutionX;
      const projectedY = originY + (y0 + row + 0.5) * resolutionY;
      if (!pointInRing(projectedX, projectedY, projectedRing)) continue;

      const index = row * pixelWidth + col;
      const r = Number(red[index]);
      const g = Number(green[index]);
      const n = Number(nir[index]);
      if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(n) || r <= 0 || g <= 0 || n <= 0) continue;
      const ndviDenominator = n + r;
      const ndwiDenominator = g + n;
      if (ndviDenominator === 0 || ndwiDenominator === 0) continue;
      ndviSum += (n - r) / ndviDenominator;
      ndwiSum += (g - n) / ndwiDenominator;
      validPixels++;
    }
  }

  if (!validPixels) return null;
  return {
    from: item.properties?.datetime ?? null,
    to: item.properties?.datetime ?? null,
    sceneId: item.id,
    cloudCover: typeof item.properties?.["eo:cloud_cover"] === "number"
      ? item.properties["eo:cloud_cover"] : null,
    ndviMean: ndviSum / validPixels,
    ndwiMean: ndwiSum / validPixels,
    validPixels
  };
}

export async function POST(request: Request) {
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
    const searchResponse = await fetch(STAC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects: geometry,
        datetime: `${from}T00:00:00Z/${to}T23:59:59Z`,
        limit: 30,
        query: { "eo:cloud_cover": { lt: 35 } },
        sortby: [{ field: "properties.datetime", direction: "desc" }]
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000)
    });
    if (!searchResponse.ok) {
      return NextResponse.json({ error: "The public satellite catalog is temporarily unavailable." }, { status: 502 });
    }
    const catalog = await searchResponse.json();
    const items: StacItem[] = Array.isArray(catalog.features) ? catalog.features.slice(0, MAX_SCENES) : [];
    if (!items.length) {
      return NextResponse.json({
        mode: "live",
        provider: "AWS Earth Search · Element 84",
        collection: "Sentinel-2 L2A",
        cloudCoverageLimit: 35,
        geometryPixelCount: null,
        observations: [],
        message: "No Sentinel-2 scenes matched this parcel, date range and cloud-cover filter."
      });
    }

    const observations = [];
    for (const item of items) {
      try {
        const observation = await calculateScene(item, geometry);
        if (observation) observations.push(observation);
      } catch (sceneError) {
        // Skip an individual unavailable scene; retain other usable acquisitions.
        if (sceneError instanceof Error && sceneError.message.includes("too large")) throw sceneError;
      }
    }

    return NextResponse.json({
      mode: "live",
      provider: "AWS Earth Search · Element 84 (public Sentinel-2 COGs)",
      collection: "Sentinel-2 L2A",
      cloudCoverageLimit: 35,
      geometryPixelCount: observations.reduce((sum, item) => sum + item.validPixels, 0),
      observations,
      message: observations.length
        ? "NDVI and NDWI were calculated from real Sentinel-2 L2A pixels inside the supplied parcel boundary."
        : "Scenes were found, but no usable pixel data could be read for this parcel and period."
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({
      error: timedOut
        ? "The public satellite request timed out. Try a shorter date range or smaller parcel."
        : error instanceof Error ? error.message : "The satellite service is temporarily unavailable."
    }, { status: 502 });
  }
}
