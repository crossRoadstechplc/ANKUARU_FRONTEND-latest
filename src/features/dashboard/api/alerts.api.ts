import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { apiError } from "@/shared/api/client";

export type AlertStatus = "Active" | "Closing Soon";
export type SellerVerification = "any" | "verified" | "unverified";

/** What a trader wants to hear about; every filter left empty matches anything. */
export type ListingAlertInput = {
  name: string;
  enabled: boolean;
  intent: "buy" | "sell" | null;
  categories: string[];
  products: string[];
  keyword: string | null;
  regions: string[];
  processes: string[];
  transaction_types: string[];
  grades: string[];
  statuses: AlertStatus[];
  /** In quintals. */
  min_quantity: number | null;
  max_quantity: number | null;
  price_currency: "USD" | "ETB" | null;
  min_price: number | null;
  max_price: number | null;
  seller_verification: SellerVerification;
};

export type ListingAlert = ListingAlertInput & {
  id: string;
  created_at: string;
  updated_at: string;
};

export async function fetchListingAlerts(): Promise<ListingAlert[]> {
  const response = await authorizedFetch("/api/my-alerts");
  if (!response.ok) throw await apiError(response, "Unable to load your listing alerts");
  return ((await response.json()) as { data: ListingAlert[] }).data;
}

export async function createListingAlert(input: ListingAlertInput): Promise<ListingAlert> {
  const response = await authorizedFetch("/api/my-alerts", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to create the alert");
  return (await response.json()) as ListingAlert;
}

export async function saveListingAlert(
  id: string,
  input: ListingAlertInput,
): Promise<ListingAlert> {
  const response = await authorizedFetch(`/api/my-alerts/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to save the alert");
  return (await response.json()) as ListingAlert;
}

export async function deleteListingAlert(id: string): Promise<void> {
  const response = await authorizedFetch(`/api/my-alerts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!response.ok) throw await apiError(response, "Unable to delete the alert");
}

/** Live listings an alert would match right now, as the server's matching engine decides. */
export type AlertPreview = { total: number; items: ListingRecord[] };

export async function previewListingAlert(input: ListingAlertInput): Promise<AlertPreview> {
  const response = await authorizedFetch("/api/my-alerts/preview", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to check matching listings");
  return (await response.json()) as AlertPreview;
}
