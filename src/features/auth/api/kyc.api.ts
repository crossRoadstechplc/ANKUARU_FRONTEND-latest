import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export type IndividualKycInput = {
  verification_type: "individual";
  identity_method: "Fayda" | "Supported ID review";
  identity_reference: string;
  notes: string;
};

export type BusinessKycInput = {
  verification_type: "business";
  business_name: string;
  registration_license: string;
  tin: string;
  representative_authority: string;
  documents_reference: string;
};

export type KycInput = IndividualKycInput | BusinessKycInput;

export type KycApplication = {
  id: string;
  verification_type: "individual" | "business";
  details: Record<string, string>;
  document_summary: string;
  status: "Pending" | "Approved" | "Declined";
  created_at: string;
};

export async function fetchMyKycApplication(): Promise<KycApplication | null> {
  const response = await authorizedFetch("/api/kyc/me");
  if (!response.ok) throw await apiError(response, "Unable to load verification status");
  return (await response.json()) as KycApplication | null;
}

export async function submitKycApplication(input: KycInput): Promise<KycApplication> {
  const response = await authorizedFetch("/api/kyc", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to submit verification details");
  return (await response.json()) as KycApplication;
}
