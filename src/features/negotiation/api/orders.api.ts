import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export type OrderStatus =
  | "confirmed"
  | "preparing"
  | "ready_for_dispatch"
  | "in_transit"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

/** An accepted agreement. `terms` is the frozen copy of what was accepted. */
export type Order = {
  id: string;
  reference: string;
  listing_id: string;
  inquiry_id: string;
  quotation_id: string | null;
  offer_id: string | null;
  buyer_id: string;
  seller_id: string;
  buyer_name: string | null;
  seller_name: string | null;
  quantity: string;
  unit: string;
  price_per_unit: string;
  currency: string;
  total_amount: string;
  terms: Record<string, unknown>;
  status: OrderStatus;
  accepted_by: string;
  accepted_at: string;
  created_at: string;
};

/** Contact details of the other trader, shared once something in the conversation is accepted. */
export type RevealedContact = { phone: string | null; email: string | null };

async function accept(path: string, body: unknown, fallback: string): Promise<Order> {
  const response = await authorizedFetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await apiError(response, fallback);
  return (await response.json()) as Order;
}

/** Accepts the quotation exactly as shown; a newer version is refused (409 terms_changed). */
export const acceptQuotation = (quotationId: string, expectedVersion: number) =>
  accept(
    `/api/quotations/${encodeURIComponent(quotationId)}/accept`,
    { expected_version: expectedVersion },
    "Unable to accept the quotation",
  );

export const acceptOffer = (offerId: string) =>
  accept(`/api/offers/${encodeURIComponent(offerId)}/accept`, {}, "Unable to accept the offer");

export type OrderRole = "all" | "buying" | "selling";

/** An order in the list, with what it is about and the viewer's side. */
export type OrderListItem = Order & {
  listing_reference: string;
  listing_product: string;
  listing_intent: "buy" | "sell";
  my_role: "buyer" | "seller";
  updated_at: string;
};

export type OrderEvent = {
  id: string;
  kind: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  actor_id: string;
  actor_name: string | null;
  details: {
    note?: string | null;
    dispatch?: DispatchDetails | null;
    lot?: { id: string; code: string; trace_code: string; mass_kg: string } | null;
  };
  created_at: string;
};

export type DispatchDetails = {
  transporter?: string | null;
  vehicle?: string | null;
  bags?: number | null;
  expected_arrival?: string | null;
  trace_code?: string | null;
};

export type OrderDetail = Order & {
  my_role: "buyer" | "seller";
  listing: {
    id: string;
    reference: string;
    intent: "buy" | "sell";
    product: string;
    product_name: string | null;
    fulfillment: string;
  } | null;
  counterpart: { id: string; name: string; verified: boolean } | null;
  contact: RevealedContact | null;
  events: OrderEvent[];
  /** The steps this trader may record now; empty when it is the other side's turn or the order is over. */
  next_steps: OrderStatus[];
};

export type OrderUpdate = {
  to: OrderStatus;
  expected_status: OrderStatus;
  note: string | null;
  dispatch?: DispatchDetails;
};

export async function fetchOrders(role: OrderRole, status: string): Promise<OrderListItem[]> {
  const query = new URLSearchParams({ role, status });
  const response = await authorizedFetch(`/api/me/orders?${query.toString()}`);
  if (!response.ok) throw await apiError(response, "Unable to load orders");
  return (await response.json()) as OrderListItem[];
}

export async function fetchOrder(orderId: string): Promise<OrderDetail> {
  const response = await authorizedFetch(`/api/orders/${encodeURIComponent(orderId)}`);
  if (!response.ok) throw await apiError(response, "Unable to load the order");
  return (await response.json()) as OrderDetail;
}

export async function updateOrderStatus(
  orderId: string,
  update: OrderUpdate,
): Promise<OrderDetail> {
  const response = await authorizedFetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(update),
  });
  if (!response.ok) throw await apiError(response, "Unable to update the order");
  return (await response.json()) as OrderDetail;
}
