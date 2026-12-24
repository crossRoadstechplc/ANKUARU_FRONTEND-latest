import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { AppNotification } from "@/features/dashboard/api/notifications.api";
import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";

export type InquiryRecord = {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  message: string;
  status: InquiryStatus;
  created_at: string;
};

export type InquiryStatus = "New" | "Responded" | "Resolved" | "Closed";

/** Inquiry lists also say which listing it concerns and who both parties are. */
export type InquiryWithContext = InquiryRecord & {
  listing_reference: string | null;
  listing_product: string | null;
  buyer_name: string | null;
  seller_name: string | null;
  /** Conversation fields: present on every list row since Phase 5. */
  kind?: "contact" | "quotation";
  last_message_at?: string | null;
  listing_intent?: "buy" | "sell";
  my_role?: "buyer" | "seller";
  archived?: boolean;
  unread_count?: number;
  last_entry?: {
    kind: string;
    body: string | null;
    sender_id: string | null;
    created_at: string;
  } | null;
  quotation_status?: string | null;
  /** The newest order made in the conversation, once a deal is agreed. */
  order_status?: string | null;
  /** The newest message a person wrote; the list previews it rather than a system note. */
  last_text?: { body: string | null; sender_id: string | null; created_at: string } | null;
};

export type InquiryCreatedEvent = {
  id: string;
  event_type: "inquiry.created";
  recipient_user_id: string;
  inquiry: InquiryRecord;
  occurred_at: string;
};

/** A listing alert matched; carries the stored notification. */
export type NotificationCreatedEvent = {
  id: string;
  event_type: "notification.created";
  recipient_user_id: string;
  notification: AppNotification;
  occurred_at: string;
};

/** A new entry in one of the trader's conversations, written by the other side. */
export type MessageCreatedEvent = {
  id: string;
  event_type: "message.created";
  recipient_user_id: string;
  inquiry_id: string;
  message: {
    id: string;
    inquiry_id: string;
    sender_id: string | null;
    kind: string;
    body: string | null;
    quotation_id: string | null;
    offer_id: string | null;
    order_id: string | null;
    created_at: string;
  };
  occurred_at: string;
};

/** The other side read the conversation up to `read_at`. */
export type ConversationReadEvent = {
  id: string;
  event_type: "conversation.read";
  recipient_user_id: string;
  inquiry_id: string;
  read_at: string;
};

export type RealtimeEvent =
  InquiryCreatedEvent | NotificationCreatedEvent | MessageCreatedEvent | ConversationReadEvent;

export type ListingRecord = {
  id: string;
  owner_id: string;
  reference: string;
  intent: "buy" | "sell";
  category: string;
  product: string;
  quantity: string | null;
  price_amount: number | null;
  price_currency: string;
  available_from: string | null;
  /** The last day the listing shows on the market; null never expires. */
  expires_at?: string | null;
  description: string | null;
  image_url: string | null;
  region: string | null;
  grade: string | null;
  process: string | null;
  transaction_type: string | null;
  source: string;
  source_reference: string | null;
  status: string;
  created_at: string;
  owner_name: string | null;
  owner_verified: boolean;
  /** The catalog's current name for `product`, which holds the product key. */
  product_name?: string | null;
  /** Why staff rejected the listing, shown to its owner. */
  review_note?: string | null;
  reviewed_at?: string | null;
  /** Available in owner listing records. */
  views?: number;
  inquiries_count?: number;
  /** Buy requests, owner records: live quotations, those new to the owner, the shortlist. */
  quotation_count?: number;
  new_quotation_count?: number;
  shortlisted_count?: number;
  /** How much of the quantity is agreed: partially fulfilled listings stay on the market. */
  fulfillment?: "open" | "partially_fulfilled" | "fulfilled";
};

export type CreateListingInput = Pick<ListingRecord, "intent" | "category" | "product"> & {
  quantity?: string;
  price_amount?: number | null;
  price_currency?: string;
  available_from?: string;
  expires_at?: string;
  description?: string;
  image_url?: string;
  region?: string;
  grade?: string;
  process?: string;
  transaction_type?: string;
  /** Save as a draft even for a verified trader, instead of submitting for approval. */
  draft?: boolean;
};

export type TelegramImportResult = {
  listing: ListingRecord;
  duplicate: boolean;
};

/** The API's page size limit; a page this long may have more after it. */
const PAGE_LIMIT = 100;

/**
 * Follows the API's `X-Next-Cursor` header until there are no more pages, or
 * until `maxPages`, so a busy market does not load without bound.
 */
export async function fetchAllPages<T>(
  load: (query: string) => Promise<Response>,
  fallback: string,
  maxPages = 5,
): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < maxPages; page++) {
    const query = new URLSearchParams({ limit: String(PAGE_LIMIT) });
    if (cursor) query.set("cursor", cursor);
    const response = await load(query.toString());
    if (!response.ok) throw await apiError(response, fallback);
    items.push(...((await response.json()) as T[]));
    cursor = response.headers.get("x-next-cursor");
    if (!cursor) break;
  }
  return items;
}

/** Live listings on the public market, newest first. */
export function fetchListings(): Promise<ListingRecord[]> {
  return fetchAllPages(
    (query) => authorizedFetch(`/api/listings?${query}`),
    "Unable to load listings",
  );
}

/** The newest live listings on one side of one category (one page, newest first). */
export async function fetchCategoryListings(
  intent: "buy" | "sell",
  category: string,
  limit = 10,
): Promise<ListingRecord[]> {
  const query = new URLSearchParams({ intent, category, limit: String(limit) });
  const response = await authorizedFetch(`/api/listings?${query}`);
  if (!response.ok) throw await apiError(response, "Unable to load listings");
  return (await response.json()) as ListingRecord[];
}

/** A live listing, or null when it does not exist or is no longer live. */
export async function fetchListing(listingId: string): Promise<ListingRecord | null> {
  const response = await authorizedFetch(`/api/listings/${encodeURIComponent(listingId)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw await apiError(response, "Unable to load listing");
  return (await response.json()) as ListingRecord;
}

export async function createListing(input: CreateListingInput): Promise<ListingRecord> {
  const response = await authorizedFetch("/api/listings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to create listing");
  return (await response.json()) as ListingRecord;
}

/** The signed-in trader's listings in every status. */
export function fetchMyListings(): Promise<ListingRecord[]> {
  return fetchAllPages(
    (query) => authorizedFetch(`/api/my-listings?${query}`),
    "Unable to load your listings",
  );
}

export async function publishMyListing(listingId: string): Promise<ListingRecord> {
  const response = await authorizedFetch(
    `/api/my-listings/${encodeURIComponent(listingId)}/publish`,
    { method: "POST" },
  );
  if (!response.ok) throw await apiError(response, "Unable to publish listing");
  return (await response.json()) as ListingRecord;
}

/** Replaces a listing's details; a submitted listing goes back to staff review. */
export async function updateMyListing(
  listingId: string,
  input: CreateListingInput,
): Promise<ListingRecord> {
  const response = await authorizedFetch(`/api/my-listings/${encodeURIComponent(listingId)}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to update listing");
  return (await response.json()) as ListingRecord;
}

/** Takes a listing off the market for good. */
export async function closeMyListing(listingId: string): Promise<ListingRecord> {
  const response = await authorizedFetch(
    `/api/my-listings/${encodeURIComponent(listingId)}/close`,
    { method: "POST" },
  );
  if (!response.ok) throw await apiError(response, "Unable to close listing");
  return (await response.json()) as ListingRecord;
}

/** Deletes a draft or rejected listing that has no inquiries. */
export async function deleteMyListing(listingId: string): Promise<void> {
  const response = await authorizedFetch(`/api/my-listings/${encodeURIComponent(listingId)}`, {
    method: "DELETE",
  });
  if (!response.ok) throw await apiError(response, "Unable to delete listing");
}

/**
 * Submits a copied Telegram trade post for review. The service holds imported
 * posts as Pending Review, so external chat content never goes live directly.
 */
export async function importTelegramListing(
  messageId: string,
  text: string,
): Promise<TelegramImportResult> {
  const response = await authorizedFetch("/api/imports/telegram", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message_id: messageId, text }),
  });
  if (!response.ok) throw await apiError(response, "Unable to import Telegram post");
  return (await response.json()) as TelegramImportResult;
}

export async function createInquiry(listingId: string, message: string): Promise<InquiryRecord> {
  const response = await authorizedFetch(
    `/api/listings/${encodeURIComponent(listingId)}/inquiries`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
    },
  );

  if (!response.ok) {
    throw await apiError(response, "Unable to send inquiry");
  }

  return (await response.json()) as InquiryRecord;
}

/** Inquiries the signed-in trader sent or received, newest first. */
export function fetchInquiries(): Promise<InquiryWithContext[]> {
  return fetchAllPages(
    (query) => authorizedFetch(`/api/inquiries?${query}`),
    "Unable to load inquiries",
  );
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
): Promise<InquiryRecord> {
  const response = await authorizedFetch(`/api/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) throw await apiError(response, "Unable to update inquiry");
  return (await response.json()) as InquiryRecord;
}

function handleEventFrame(frame: string, onEvent: (event: RealtimeEvent) => void) {
  const data = frame
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart())
    .join("\n");
  if (!data) return;
  try {
    const event = JSON.parse(data) as RealtimeEvent;
    if (
      event.event_type === "inquiry.created" ||
      event.event_type === "notification.created" ||
      event.event_type === "message.created" ||
      event.event_type === "conversation.read"
    )
      onEvent(event);
  } catch {
    // Ignore malformed events and keep the realtime connection alive.
  }
}

/**
 * Streams server-sent events from the API. This reads the stream with fetch
 * rather than EventSource so it can send identity headers. It reconnects after
 * network failures and stops if the session is rejected.
 */
export function subscribeToRealtime(onEvent: (event: RealtimeEvent) => void): () => void {
  const controller = new AbortController();
  const { signal } = controller;

  void (async () => {
    while (!signal.aborted) {
      try {
        const response = await authorizedFetch("/api/events", {
          headers: { accept: "text/event-stream" },
          signal,
        });
        if (response.status === 401 || response.status === 403) return;
        if (response.ok && response.body) {
          const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
          let buffer = "";
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += value.replaceAll("\r\n", "\n");
            let end;
            while ((end = buffer.indexOf("\n\n")) >= 0) {
              handleEventFrame(buffer.slice(0, end), onEvent);
              buffer = buffer.slice(end + 2);
            }
          }
        }
      } catch {
        // Network failure or abort; the loop condition decides whether to retry.
      }
      if (signal.aborted) return;
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  })();

  return () => controller.abort();
}

/** One page of the browse page, filtered and sorted by the API, with its counts. */
export type BrowseResponse = {
  items: ListingRecord[];
  /** Listings matching every filter, on every page. */
  total: number;
  page: number;
  page_size: number;
  facets?: {
    intent: { buy: number; sell: number };
    /** Per category on the chosen side (the commodity pills). */
    category: Record<string, number>;
    /** Per region as stored (lower case), under every other filter. */
    region: Record<string, number>;
    /** Every public listing, to tell "no listings yet" from "nothing matches". */
    market_total: number;
  };
};

/** The browse page's listings for `query` (built by `browseQueryString`). */
export async function fetchBrowsePage(query: string): Promise<BrowseResponse> {
  // Signed in, so the API includes prices (visitors get listings without them).
  const response = await authorizedFetch(`/api/listings/browse?${query}`);
  if (!response.ok) throw await apiError(response, "Unable to load listings");
  return (await response.json()) as BrowseResponse;
}

/** The ids of the listings that carry the "New" ribbon. */
export async function fetchNewListingIds(): Promise<string[]> {
  // Always ask the server: the browser's copy may predate a listing just posted.
  const response = await apiFetch(`${API_BASE_URL}/api/listings/new-ids`, { cache: "no-cache" });
  if (!response.ok) throw await apiError(response, "Unable to load new listings");
  return ((await response.json()) as { ids: string[] }).ids;
}

/** A count of live listings under one category and value (a product or a location). */
export type ListingTally = { category: string; name: string; count: number };
export type ListingOptions = {
  categories: Record<string, number>;
  products: ListingTally[];
  regions: ListingTally[];
};

/** Live listing, product and location counts per category. */
export async function fetchListingOptions(): Promise<ListingOptions> {
  const response = await apiFetch(`${API_BASE_URL}/api/listings/options`);
  if (!response.ok) throw await apiError(response, "Unable to load listing options");
  return (await response.json()) as ListingOptions;
}

/** Uploads a listing photo (already resized) and returns its public URL. */
export async function uploadListingImage(image: Blob): Promise<string> {
  const response = await authorizedFetch("/api/uploads/listing-image", {
    method: "POST",
    headers: { "Content-Type": image.type || "image/jpeg" },
    body: image,
  });
  if (!response.ok) throw await apiError(response, "The photo could not be uploaded");
  const { url } = (await response.json()) as { url: string };
  return url;
}
