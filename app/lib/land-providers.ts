export type LandProviderInfo = {
  code: string;
  identifierLabel: string;
  support: "documented" | "portal-only";
  note: string;
};

// RBIH ULI/LRS documentation lists these 14 state backends. This is
// documentation coverage, not proof that this app has API credentials.
export const landProviders: Record<string, LandProviderInfo> = {
  "Andhra Pradesh": { code: "AP", identifierLabel: "Survey number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Assam": { code: "AS", identifierLabel: "Dag number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Chhattisgarh": { code: "CG", identifierLabel: "Khasra number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Gujarat": { code: "GJ", identifierLabel: "Survey number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Himachal Pradesh": { code: "HP", identifierLabel: "State parcel ID", support: "documented", note: "RBIH LRS documentation lists this state; confirm the current identifier fields with the provider." },
  "Karnataka": { code: "KA", identifierLabel: "Survey number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Madhya Pradesh": { code: "MP", identifierLabel: "Survey / Khasra number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Maharashtra": { code: "MH", identifierLabel: "Survey number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Odisha": { code: "OD", identifierLabel: "Khata number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Puducherry": { code: "PY", identifierLabel: "State parcel ID", support: "documented", note: "RBIH LRS documentation lists this territory; confirm the current identifier fields with the provider." },
  "Rajasthan": { code: "RJ", identifierLabel: "Khata number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Tamil Nadu": { code: "TN", identifierLabel: "Survey number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Tripura": { code: "TR", identifierLabel: "Dag number", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." },
  "Uttar Pradesh": { code: "UP", identifierLabel: "ULPIN (16-digit)", support: "documented", note: "RBIH LRS integration flow documented; access approval/credentials required." }
};

export function getLandProvider(stateName: string): LandProviderInfo | null {
  return landProviders[stateName] ?? null;
}
