import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      verified: false,
      code: "OFFICIAL_DATA_SOURCE_NOT_CONNECTED",
      message:
        "No authorised government land-record API is configured for this deployment. No owner, extent, title or parcel-boundary information has been retrieved. Use the official source links to verify the current record."
    },
    { status: 503 }
  );
}
