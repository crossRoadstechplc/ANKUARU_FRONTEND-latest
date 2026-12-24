import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

import type { DeliveryTerms } from "./quotations.api";

export type OfferStatus =
  "open" | "accepted" | "declined" | "countered" | "withdrawn" | "expired" | "unsuccessful";

export type Offer = {
  id: string;
  inquiry_id: string;
  quotation_id: string | null;
  previous_offer_id: string | null;
  from_trader_id: string;
  to_trader_id: string;
  from_name: string | null;
  to_name: string | null;
  price_per_unit: string;
  currency: string;
  quantity: string;
  unit: string;
  total_amount: string;
  delivery_terms: DeliveryTerms;
  delivery_terms_other: string | null;
  delivery_location: string;
  delivery_date: string;
  valid_until: string;
  message: string | null;
  /** An open offer past its validity already reads as expired. */
  status: OfferStatus;
  created_at: string;
  updated_at: string;
  accepted_at: string | null;
};

export type OfferInput = {
  price_per_unit: string;
  quantity: string;
  currency: string;
  unit: string;
  delivery_terms: DeliveryTerms;
  delivery_terms_other: string | null;
  delivery_location: string;
  delivery_date: string;
  valid_until: string;
  message: string | null;
};

/** Why a new offer cannot be made right now; null when it can. */
export type OfferBlock =
  | "verification_required"
  | "listing_closed"
  | "quotation_required"
  | "quotation_closed"
  | "offer_open";

export type OfferAvailability = {
  can_offer: boolean;
  reason: OfferBlock | null;
  defaults: {
    valid_until: string;
    max_valid_until: string;
    delivery_terms: DeliveryTerms[];
    remaining_quantity: string | null;
  };
};

async function send(path: string, body: unknown, fallback: string): Promise<Offer> {
  const response = await authorizedFetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await apiError(response, fallback);
  return (await response.json()) as Offer;
}

const offerPath = (id: string, action: string) => `/api/offers/${encodeURIComponent(id)}/${action}`;

export const makeOffer = (inquiryId: string, input: OfferInput) =>
  send(`/api/inquiries/${encodeURIComponent(inquiryId)}/offers`, input, "Unable to send the offer");

export const counterOffer = (offerId: string, input: OfferInput) =>
  send(offerPath(offerId, "counter"), input, "Unable to send the counter-offer");

export const declineOffer = (offerId: string, reason: string | null) =>
  send(offerPath(offerId, "decline"), { reason }, "Unable to decline the offer");

export const withdrawOffer = (offerId: string, reason: string | null) =>
  send(offerPath(offerId, "withdraw"), { reason }, "Unable to withdraw the offer");
