import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      verified: false,
      code: "OFFICIAL_DATA_SOURCE_NOT_CONNECTED",
      message:
        "Official title and lien verification must be completed in the source portals. No verified revenue record was returned for this review."
    },
    { status: 503 }
  );
}
