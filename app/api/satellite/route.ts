import { NextResponse } from "next/server";

const STAC_URL = "https://stac.dataspace.copernicus.eu/v1/search";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { error: "Enter valid latitude and longitude coordinates." },
        { status: 400 }
      );
    }

    const end = new Date();
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 365);

    const response = await fetch(STAC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects: {
          type: "Point",
          coordinates: [longitude, latitude]
        },
        datetime: `${start.toISOString()}/${end.toISOString()}`,
        limit: 8,
        query: {
          "eo:cloud_cover": { lte: 50 }
        },
        sortby: [{ field: "properties.datetime", direction: "desc" }]
      }),
      cache: "no-store"
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Copernicus catalogue returned HTTP ${response.status}. Please try again later.` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const scenes = (data.features ?? []).map((feature: any) => {
      const assets = feature.assets ?? {};
      const previewAsset =
        assets.thumbnail ?? assets.preview ?? assets.visual ?? null;
      const previewUrl =
        typeof previewAsset?.href === "string" &&
        previewAsset.href.startsWith("https://")
          ? previewAsset.href
          : null;

      return {
        id: feature.id,
        date: feature.properties?.datetime ?? null,
        cloudCover: feature.properties?.["eo:cloud_cover"] ?? null,
        platform: feature.properties?.platform ?? "Sentinel-2",
        tile: feature.properties?.["s2:mgrs_tile"] ?? null,
        previewUrl
      };
    });

    return NextResponse.json({
      source: "Copernicus Data Space Ecosystem STAC",
      collection: "Sentinel-2 Level-2A",
      latitude,
      longitude,
      scenes
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach the Copernicus catalogue. Please try again." },
      { status: 500 }
    );
  }
}
