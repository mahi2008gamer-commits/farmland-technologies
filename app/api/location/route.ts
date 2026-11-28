import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 21600;

type Row = { code: string; name: string };

function normalizeRows(payload: any): Row[] {
  const source = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload?.results)
          ? payload.results
          : [];
  return source.map((item: any) => {
    const rawName = item?.name;
    const nestedName = rawName && typeof rawName === "object"
      ? rawName.en ?? rawName.english ?? rawName.english_name ?? rawName.nameEnglish ?? rawName.name_english ?? rawName.value ?? ""
      : rawName;
    return {
      code: String(item?.lgdCode ?? item?.lgd_code ?? item?.lgdcode ?? item?.villageCode ?? item?.village_code ?? item?.lgd ?? item?.code ?? item?.id ?? ""),
      name: String(item?.nameEnglish ?? item?.name_english ?? item?.english_name ?? item?.name_en ?? item?.state_name ?? item?.district_name ?? item?.subdistrict_name ?? item?.village_name ?? item?.village_name_english ?? nestedName ?? item?.villageName ?? item?.subdistrictName ?? item?.districtName ?? "")
    };
  }).filter((row: Row) => row.code && row.name && row.name !== "[object Object]").sort((a: Row, b: Row) => a.name.localeCompare(b.name, "en"));
}

async function getRows(url: string): Promise<Row[]> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error(`Location source returned ${response.status}`);
  const payload = await response.json();
  if (payload?.success === false || payload?.error) throw new Error(payload?.error?.message || "Location source returned an error");
  const rows = normalizeRows(payload);
  if (!rows.length) throw new Error("Location source returned no records");
  return rows;
}

async function firstWorking(urls: string[]): Promise<Row[]> {
  let lastError: unknown;
  for (const url of urls) {
    try { return await getRows(url); } catch (error) { lastError = error; }
  }
  throw lastError instanceof Error ? lastError : new Error("All location sources are unavailable");
}

async function getVillagePages(baseUrl: string): Promise<Row[]> {
  const all: Row[] = [];
  for (let page = 1; page <= 50; page++) {
    const separator = baseUrl.includes("?") ? "&" : "?";
    const response = await fetch(`${baseUrl}${separator}page=${page}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 21600 },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`Village source returned ${response.status}`);
    const payload = await response.json();
    if (payload?.success === false || payload?.error) throw new Error(payload?.error?.message || "Village source returned an error");
    const rows = normalizeRows(payload);
    if (!rows.length) break;
    all.push(...rows);
    if (rows.length < 100) break;
  }
  if (!all.length) throw new Error("Village source returned no records");
  return all;
}


export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const level = searchParams.get("level") || "";
  const state = searchParams.get("state") || "";
  const district = searchParams.get("district") || "";
  const subdistrict = searchParams.get("subdistrict") || "";
  const numeric = (value: string) => /^\d{1,8}$/.test(value);

  try {
    const debugLevel = level;
    const debugUrl = debugLevel === "debug-vov-states"
      ? "https://www.voiceofvillage.com/api/v1/states"
      : debugLevel === "debug-vov-districts" && searchParams.get("stateSlug")
        ? `https://www.voiceofvillage.com/api/v1/states/${encodeURIComponent(searchParams.get("stateSlug") || "")}/districts`
        : debugLevel === "debug-vov-mandals" && searchParams.get("districtId")
          ? `https://www.voiceofvillage.com/api/v1/districts/${encodeURIComponent(searchParams.get("districtId") || "")}/mandals`
          : "";
    if (debugUrl) {
      const response = await fetch(debugUrl, { headers: { Accept: "application/json" }, next: { revalidate: 21600 }, signal: AbortSignal.timeout(10000) });
      const payload = await response.json();
      return NextResponse.json(payload, { status: response.status });
    }
    let rows: Row[];
    if (level === "states") {
      rows = await firstWorking([
        "https://api.dharun.dev/v1/lgd/states",
        "https://lgd-json-api.vercel.app/api/states?limit=100",
        "https://india-lgd-index-api.vercel.app/v1/states"
      ]);
    } else if (level === "districts" && numeric(state)) {
      rows = await firstWorking([
        `https://api.dharun.dev/v1/lgd/districts?state=${state}`,
        `https://lgd-json-api.vercel.app/api/districts?stateCode=${state}&limit=100`,
        `https://india-lgd-index-api.vercel.app/v1/districts?state=${state}`
      ]);
    } else if (level === "subdistricts" && numeric(district)) {
      rows = await firstWorking([
        `https://api.dharun.dev/v1/lgd/subdistricts?district=${district}`,
        `https://lgd-json-api.vercel.app/api/subdistricts?districtCode=${district}&limit=100`,
        `https://india-lgd-index-api.vercel.app/v1/subdistricts?district=${district}`
      ]);
    } else if (level === "villages" && numeric(subdistrict)) {
      try {
        rows = await getVillagePages(`https://www.voiceofvillage.com/api/v1/mandals/${subdistrict}/villages`);
      } catch {
        rows = await firstWorking([
          `https://api.dharun.dev/v1/lgd/villages?subdistrict=${subdistrict}`,
          `https://lgd-json-api.vercel.app/api/villages?subdistrictCode=${subdistrict}&limit=100`
        ]);
      }
    } else {
      return NextResponse.json({ error: "Invalid location level or missing parent code." }, { status: 400 });
    }

    return NextResponse.json(
      { data: rows },
      { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Location directory unavailable", data: [] },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
