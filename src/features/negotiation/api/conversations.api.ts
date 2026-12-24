import { authorizedFetch } from "@/features/auth/api/auth.api";
import {
  fetchAllPages,
  type InquiryStatus,
  type InquiryWithContext,
  type MessageCreatedEvent,
} from "@/features/marketplace/api/marketplace.api";
import type { Offer, OfferAvailability } from "@/features/negotiation/api/offers.api";
import type { Order, RevealedContact } from "@/features/negotiation/api/orders.api";
import type { Quotation } from "@/features/negotiation/api/quotations.api";
import { apiError } from "@/shared/api/client";

export type ConversationBox = "inbox" | "archived";
export type Conversation = InquiryWithContext;

/** One entry in a conversation: a text, a quotation sent, or a note about what happened. */
export type ThreadMessage = MessageCreatedEvent["message"];

export type ConversationDetail = {
  id: string;
  kind: "contact" | "quotation";
  status: InquiryStatus;
  created_at: string;
  last_message_at: string | null;
  my_role: "buyer" | "seller";
  archived: boolean;
  my_last_read_at: string | null;
  counterpart_last_read_at: string | null;
  contact_revealed_at: string | null;
  listing: {
    id: string;
    reference: string;
    intent: "buy" | "sell";
    category: string;
    product: string;
    product_name: string | null;
    quantity: string | null;
    grade: string | null;
    process: string | null;
    region: string | null;
    owner_id: string;
    live: boolean;
    fulfillment: "open" | "partially_fulfilled" | "fulfilled";
    currency: string;
    quantity_amount: string | null;
    quantity_unit: string | null;
    price_amount: string | null;
  };
  counterpart: {
    id: string;
    name: string;
    verified: boolean;
    tier: string | null;
    member_since: string;
  } | null;
  quotations: Quotation[];
  /** Newest first; at most one is open. */
  offers: Offer[];
  offer_availability: OfferAvailability;
  orders: Order[];
  /** Phone and email of the other trader, only after an acceptance here. */
  contact: RevealedContact | null;
};

export type MessagePage = { items: ThreadMessage[]; next: string | null };

const path = (id: string, rest = "") => `/api/inquiries/${encodeURIComponent(id)}${rest}`;

/** The trader's conversations in one box, most recent activity first. */
export function fetchConversations(box: ConversationBox, search: string): Promise<Conversation[]> {
  return fetchAllPages((query) => {
    const params = new URLSearchParams(query);
    params.set("box", box);
    if (search) params.set("search", search);
    return authorizedFetch(`/api/inquiries?${params.toString()}`);
  }, "Unable to load messages");
}

export async function fetchUnreadConversations(): Promise<number> {
  const response = await authorizedFetch("/api/inquiries/unread-count");
  if (!response.ok) throw await apiError(response, "Unable to load messages");
  return ((await response.json()) as { conversations: number }).conversations;
}

export async function fetchConversation(id: string): Promise<ConversationDetail> {
  const response = await authorizedFetch(path(id));
  if (!response.ok) throw await apiError(response, "Unable to load this conversation");
  return (await response.json()) as ConversationDetail;
}

/** A page of entries, newest first; `cursor` goes further back. */
export async function fetchMessages(id: string, cursor: string | null): Promise<MessagePage> {
  const query = new URLSearchParams({ limit: "50" });
  if (cursor) query.set("cursor", cursor);
  const response = await authorizedFetch(path(id, `/messages?${query.toString()}`));
  if (!response.ok) throw await apiError(response, "Unable to load messages");
  return {
    items: (await response.json()) as ThreadMessage[],
    next: response.headers.get("x-next-cursor"),
  };
}

export async function sendMessage(id: string, body: string): Promise<ThreadMessage> {
  const response = await authorizedFetch(path(id, "/messages"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ body }),
  });
  if (!response.ok) throw await apiError(response, "Unable to send the message");
  return (await response.json()) as ThreadMessage;
}

async function post(id: string, action: "read" | "archive" | "unarchive") {
  const response = await authorizedFetch(path(id, `/${action}`), { method: "POST" });
  if (!response.ok) throw await apiError(response, "Unable to update the conversation");
}

export const markConversationRead = (id: string) => post(id, "read");
export const archiveConversation = (id: string) => post(id, "archive");
export const unarchiveConversation = (id: string) => post(id, "unarchive");
