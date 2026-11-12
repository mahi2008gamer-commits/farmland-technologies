import { NextResponse } from "next/server";
import { getRbihLrsReadiness } from "@/app/lib/rbih-lrs-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Reports only whether server-side setup fields exist.
 * Never returns credential values and never attempts a government lookup.
 */
export async function GET() {
  const readiness = getRbihLrsReadiness();

  return NextResponse.json({
    provider: "RBIH Unified Lending Interface · Land Records Service",
    ...readiness,
    message: readiness.status === "not_configured"
      ? "RBIH access is not configured. This app cannot retrieve government land records."
      : "Configuration fields are present, but authorization, API subscription, JWT authentication, and live lookup are not verified. Live lookup remains disabled.",
    documentation: "https://docs.rbihub.in/unified-lending-interface/getting-started/service-integration/lrs",
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
