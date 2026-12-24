import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export const DELIVERY_TERMS = [
  "ex_warehouse",
  "delivered_to_buyer",
  "exw",
  "fca",
  "fob",
  "cfr",
  "cif",
  "other",
] as const;
export type DeliveryTerms = (typeof DELIVERY_TERMS)[number];

export type QuotationStatus =
  | "submitted"
  | "shortlisted"
  | "negotiating"
  | "accepted"
  | "declined"
  | "withdrawn"
  | "expired"
  | "unsuccessful";

/** A quotation as the API returns it; amounts are exact decimal strings. */
export type Quotation = {
  id: string;
  listing_id: string;
  inquiry_id: string;
  seller_id: string;
  seller_name: string | null;
  price_per_unit: string;
  currency: string;
  quantity: string;
  unit: string;
  total_amount: string;
  grade: string | null;
  process: string | null;
  origin: string | null;
  harvest_year: number | null;
  specifications: Record<string, string | number | boolean>;
  delivery_terms: DeliveryTerms;
  delivery_terms_other: string | null;
  delivery_location: string;
  delivery_date: string;
  delivery_notes: string | null;
  valid_until: string;
  message: string | null;
  status: QuotationStatus;
  version: number;
  previous_quotation_id: string | null;
  shortlisted_at: string | null;
  accepted_at: string | null;
  declined_at: string | null;
  withdrawn_at: string | null;
  withdrawal_reason: string | null;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
};

/** What the signed-in trader can do on a buy request; drives the listing page's button. */
export type QuotationViewerState =
  | "owner"
  | "verification_required"
  | "role_not_allowed"
  | "not_a_buy_request"
  | "closed"
  | "fulfilled"
  | "can_submit"
  | "limit_reached"
  | "editable"
  | "in_review"
  | "accepted"
  | "declined";

export type QuotationUsage = { used: number; limit: number; remaining: number; resets_at: string };

export type ListingQuotations = {
  viewer_state: QuotationViewerState;
  /** Null when admins hide the count from sellers. */
  quotation_count: number | null;
  listing: {
    id: string;
    intent: "buy" | "sell";
    currency: string;
    quantity_amount: string | null;
    quantity_unit: string | null;
    remaining_quantity: string | null;
    fulfillment: "open" | "partially_fulfilled" | "fulfilled";
    live: boolean;
  };
  defaults: { valid_until: string; max_valid_until: string; delivery_terms: DeliveryTerms[] };
  usage: QuotationUsage | null;
  /** The owner sees every quotation; anyone else their own attempts, newest first. */
  items: Quotation[];
};

export type QuotationInput = {
  price_per_unit: string;
  quantity: string;
  currency?: string;
  unit?: string;
  grade?: string | null;
  process?: string | null;
  origin?: string | null;
  harvest_year?: number | null;
  delivery_terms: DeliveryTerms;
  delivery_terms_other?: string | null;
  delivery_location: string;
  delivery_date: string;
  valid_until?: string;
  delivery_notes?: string | null;
  message?: string | null;
  /** Set when editing: the version the form was filled from. */
  expected_version?: number;
};

export type MyQuotation = Quotation & {
  listing_reference: string;
  listing_product: string;
  listing_category: string;
  listing_live: boolean;
  buyer_name: string | null;
};

const json = { "content-type": "application/json" };

export async function fetchListingQuotations(listingId: string): Promise<ListingQuotations> {
  const response = await authorizedFetch(
    `/api/listings/${encodeURIComponent(listingId)}/quotations`,
  );
  if (!response.ok) throw await apiError(response, "Unable to load quotations");
  return (await response.json()) as ListingQuotations;
}

/** Submits a quotation, or edits the current one when `expected_version` is set. */
export async function submitQuotation(
  listingId: string,
  input: QuotationInput,
): Promise<Quotation> {
  const response = await authorizedFetch(
    `/api/listings/${encodeURIComponent(listingId)}/quotations`,
    {
      method: "POST",
      headers: json,
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) throw await apiError(response, "Unable to submit the quotation");
  return (await response.json()) as Quotation;
}

export async function withdrawQuotation(
  quotationId: string,
  reason: string | null,
): Promise<Quotation> {
  const response = await authorizedFetch(
    `/api/quotations/${encodeURIComponent(quotationId)}/withdraw`,
    {
      method: "POST",
      headers: json,
      body: JSON.stringify({ reason }),
    },
  );
  if (!response.ok) throw await apiError(response, "Unable to withdraw the quotation");
  return (await response.json()) as Quotation;
}

export type MyQuotationsFilter = "active" | QuotationStatus | null;

/** One page of the seller's quotations, with the cursor of the next page. */
export async function fetchMyQuotations(
  status: MyQuotationsFilter,
  cursor: string | null,
): Promise<{ items: MyQuotation[]; next: string | null }> {
  const query = new URLSearchParams({ limit: "20" });
  if (status) query.set("status", status);
  if (cursor) query.set("cursor", cursor);
  const response = await authorizedFetch(`/api/me/quotations?${query.toString()}`);
  if (!response.ok) throw await apiError(response, "Unable to load your quotations");
  return {
    items: (await response.json()) as MyQuotation[],
    next: response.headers.get("x-next-cursor"),
  };
}

export async function fetchQuotationUsage(): Promise<QuotationUsage> {
  const response = await authorizedFetch("/api/me/quotation-usage");
  if (!response.ok) throw await apiError(response, "Unable to load your quotation limit");
  return (await response.json()) as QuotationUsage;
}

export const REQUEST_SORTS = [
  "newest",
  "price_asc",
  "price_desc",
  "quantity_desc",
  "delivery_asc",
  "expiry_asc",
] as const;
export type RequestSort = (typeof REQUEST_SORTS)[number];
export type RequestFilter = "all" | "active" | "new" | QuotationStatus;

/** A quotation as the buyer compares it: who the seller is, and whether it is new to them. */
export type RequestQuotation = Quotation & {
  is_new: boolean;
  seller_verified: boolean;
  seller_tier: "registered" | "individual" | "business";
  seller_member_since: string;
};

export type RequestQuotations = {
  listing: {
    id: string;
    reference: string;
    category: string;
    product: string;
    product_name: string | null;
    grade: string | null;
    process: string | null;
    region: string | null;
    quantity: string | null;
    quantity_amount: string | null;
    quantity_unit: string | null;
    remaining_quantity: string | null;
    price_amount: string | null;
    price_currency: string;
    fulfillment: "open" | "partially_fulfilled" | "fulfilled";
    status: string;
    expires_at: string | null;
    live: boolean;
  };
  summary: Record<QuotationStatus | "total" | "new" | "active", number>;
  /** More than the API sends at once; the newest are shown. */
  truncated: boolean;
  items: RequestQuotation[];
};

/** Every quotation on the signed-in trader's buy request. */
export async function fetchRequestQuotations(
  listingId: string,
  query: { status: RequestFilter; sort: RequestSort; search: string },
): Promise<RequestQuotations> {
  const params = new URLSearchParams({ status: query.status, sort: query.sort });
  if (query.search.trim()) params.set("search", query.search.trim());
  const response = await authorizedFetch(
    `/api/my-listings/${encodeURIComponent(listingId)}/quotations?${params.toString()}`,
  );
  if (!response.ok) throw await apiError(response, "Unable to load quotations");
  return (await response.json()) as RequestQuotations;
}

/** The buyer has looked at every quotation on the request as it stands. */
export async function markRequestQuotationsSeen(listingId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/my-listings/${encodeURIComponent(listingId)}/quotations/seen`,
    { method: "POST" },
  );
  if (!response.ok) throw await apiError(response, "Unable to update quotations");
}

async function quotationAction(
  quotationId: string,
  action: "shortlist" | "unshortlist" | "decline",
  body?: object,
): Promise<Quotation> {
  const response = await authorizedFetch(
    `/api/quotations/${encodeURIComponent(quotationId)}/${action}`,
    {
      method: "POST",
      headers: json,
      body: JSON.stringify(body ?? {}),
    },
  );
  if (!response.ok) throw await apiError(response, "Unable to update the quotation");
  return (await response.json()) as Quotation;
}

export const shortlistQuotation = (quotationId: string) =>
  quotationAction(quotationId, "shortlist");
export const unshortlistQuotation = (quotationId: string) =>
  quotationAction(quotationId, "unshortlist");
export const declineQuotation = (quotationId: string, reason: string | null) =>
  quotationAction(quotationId, "decline", { reason });

export type QuotationRevision = {
  version: number;
  snapshot: Record<string, unknown>;
  changed_by: string;
  created_at: string;
};

/** Every version of a quotation, newest first. */
export async function fetchQuotationRevisions(quotationId: string): Promise<QuotationRevision[]> {
  const response = await authorizedFetch(
    `/api/quotations/${encodeURIComponent(quotationId)}/revisions`,
  );
  if (!response.ok) throw await apiError(response, "Unable to load the quotation history");
  return (await response.json()) as QuotationRevision[];
}
