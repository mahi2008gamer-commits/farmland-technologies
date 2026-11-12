/**
 * RBIH LRS configuration readiness only.
 *
 * This module deliberately does not authenticate or call RBIH. Actual LRS
 * access requires an onboarded organization, IP/URL allowlisting, service
 * subscription approval, JWT credentials/certificates, and a valid consent
 * artefact. Populated environment variables do not prove a lookup is live.
 */
export type RbihLrsReadiness = {
  credentialsPresent: boolean;
  consentPresent: boolean;
  baseUrlsPresent: boolean;
  lookupEnabled: false;
  status: "not_configured" | "credentials_present_access_not_verified";
  missing: string[];
};

export function getRbihLrsReadiness(
  env: NodeJS.ProcessEnv = process.env
): RbihLrsReadiness {
  const required: Array<[string, string | undefined]> = [
    ["RBIH_LRS_CLIENT_ID", env.RBIH_LRS_CLIENT_ID],
    ["RBIH_LRS_CLIENT_SECRET", env.RBIH_LRS_CLIENT_SECRET],
    ["RBIH_LRS_CONSENT_ID", env.RBIH_LRS_CONSENT_ID],
    ["RBIH_LRS_BASE_URL", env.RBIH_LRS_BASE_URL],
    ["RBIH_AUTH_BASE_URL", env.RBIH_AUTH_BASE_URL],
  ];
  const missing = required.filter(([, value]) => !value?.trim()).map(([name]) => name);
  const credentialsPresent = Boolean(
    env.RBIH_LRS_CLIENT_ID?.trim() && env.RBIH_LRS_CLIENT_SECRET?.trim()
  );
  const consentPresent = Boolean(env.RBIH_LRS_CONSENT_ID?.trim());
  const baseUrlsPresent = Boolean(
    env.RBIH_LRS_BASE_URL?.trim() && env.RBIH_AUTH_BASE_URL?.trim()
  );

  return {
    credentialsPresent,
    consentPresent,
    baseUrlsPresent,
    lookupEnabled: false,
    status: missing.length
      ? "not_configured"
      : "credentials_present_access_not_verified",
    missing,
  };
}
