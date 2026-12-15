import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { NewsItem } from "@/features/marketplace/data/news";
import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";

/** Structured tender/event details (all nullable; unused by news). */
export type ContentDetails = {
  location: string | null;
  quantity: string | null;
  deadline_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  contact: string | null;
  link_url: string | null;
};

export type AdminNewsPost = ContentDetails & {
  id: string;
  title: string;
  title_am: string | null;
  summary: string;
  body: string;
  category: NewsItem["category"];
  kind: "News" | "Tender" | "Event";
  source: string;
  image_url: string | null;
  featured: boolean;
  published_at: string | null;
  status: "Draft" | "Pending Review" | "Published" | "Rejected";
  submitted_by: string | null;
  submitter_name?: string | null;
  created_at: string;
  updated_at: string;
};

export type ExchangeRate = {
  id: string;
  base_currency: string;
  quote_currency: string;
  rate: string;
  effective_at: string;
  created_at: string;
};

export type CreateNewsPostInput = Partial<ContentDetails> & {
  title: string;
  title_am: string | null;
  summary: string;
  body: string;
  category: NewsItem["category"];
  kind: "News" | "Tender" | "Event";
  source: string;
  image_url: string | null;
  featured: boolean;
  status: "Draft" | "Published";
};

export type CreateExchangeRateInput = {
  base_currency: string;
  quote_currency: string;
  rate: string;
  effective_at: string;
};

export const HOME_CONTENT_LIMIT = 6;
export const CONTENT_PAGE_SIZE = 12;

export type PublicContentPage = {
  items: NewsItem[];
  nextCursor: string | null;
};

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Content management request failed");
  return (await response.json()) as T;
}

function publicContentUrl(kind: "news" | "tenders" | "events", limit?: number): string {
  const url = new URL(`/api/content/${kind}`, API_BASE_URL);
  if (limit !== undefined) url.searchParams.set("limit", String(limit));
  return url.toString();
}

async function fetchPublicContentPage(
  kind: "news" | "tenders" | "events",
  limit: number,
  cursor?: string,
): Promise<PublicContentPage> {
  const url = new URL(publicContentUrl(kind, limit));
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await apiFetch(url);
  if (!response.ok) throw await apiError(response, `Unable to load ${kind}`);
  return {
    items: (await response.json()) as NewsItem[],
    nextCursor: response.headers.get("X-Next-Cursor"),
  };
}

export async function fetchPublicNews(limit?: number): Promise<NewsItem[]> {
  const response = await apiFetch(publicContentUrl("news", limit));
  if (!response.ok) throw await apiError(response, "Unable to load news");
  return (await response.json()) as NewsItem[];
}

export const fetchPublicNewsPage = (limit: number, cursor?: string) =>
  fetchPublicContentPage("news", limit, cursor);

export async function fetchPublicTenders(limit?: number): Promise<NewsItem[]> {
  const response = await apiFetch(publicContentUrl("tenders", limit));
  if (!response.ok) throw await apiError(response, "Unable to load tenders");
  return (await response.json()) as NewsItem[];
}

export const fetchPublicTendersPage = (limit: number, cursor?: string) =>
  fetchPublicContentPage("tenders", limit, cursor);

export async function fetchPublicEvents(limit?: number): Promise<NewsItem[]> {
  const response = await apiFetch(publicContentUrl("events", limit));
  if (!response.ok) throw await apiError(response, "Unable to load events");
  return (await response.json()) as NewsItem[];
}

export const fetchPublicEventsPage = (limit: number, cursor?: string) =>
  fetchPublicContentPage("events", limit, cursor);

export async function fetchPublicPost(
  kind: "news" | "tenders" | "events",
  id: string,
): Promise<NewsItem> {
  // News stories are public; full tenders and events need a signed-in account.
  const response = await authorizedFetch(`/api/content/${kind}/${encodeURIComponent(id)}`);
  const label = kind === "news" ? "news story" : kind === "tenders" ? "tender" : "event";
  if (!response.ok) throw await apiError(response, `Unable to load ${label}`);
  return (await response.json()) as NewsItem;
}

export const fetchAdminPosts = (kind: AdminNewsPost["kind"] = "News") =>
  adminRequest<AdminNewsPost[]>(`/api/content/admin/posts?kind=${encodeURIComponent(kind)}`);

export const createAdminPost = (input: CreateNewsPostInput) =>
  adminRequest<AdminNewsPost>("/api/content/admin/posts", {
    method: "POST",
    body: JSON.stringify(input),
  });

/** Replaces a post's content; its status is changed separately. */
export const updateAdminPost = (id: string, input: Omit<CreateNewsPostInput, "status">) =>
  adminRequest<AdminNewsPost>(`/api/content/admin/posts/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const updateAdminPostStatus = (
  id: string,
  status: Exclude<AdminNewsPost["status"], "Pending Review">,
) =>
  adminRequest<AdminNewsPost>(`/api/content/admin/posts/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const fetchAdminExchangeRates = () =>
  adminRequest<ExchangeRate[]>("/api/content/admin/exchange-rates");

export const createAdminExchangeRate = (input: CreateExchangeRateInput) =>
  adminRequest<ExchangeRate>("/api/content/admin/exchange-rates", {
    method: "POST",
    body: JSON.stringify(input),
  });

/* ------------------------------------------------------------------ */
/* News readership                                                     */
/* ------------------------------------------------------------------ */

export type NewsPostStats = {
  id: string;
  title: string;
  category: AdminNewsPost["category"];
  published_at: string | null;
  views: number;
  readers: number;
  shares: number;
  avg_read_seconds: number;
};

export type NewsStatistics = {
  days: number;
  totals: { views: number; readers: number; shares: number };
  posts: NewsPostStats[];
  daily: { day: string; views: number; readers: number }[];
};

/** Views, unique readers, shares and reading time per published post. */
export const fetchNewsStatistics = (days: number, postId?: string) =>
  adminRequest<NewsStatistics>(
    `/api/content/admin/news-statistics?days=${days}${postId ? `&post_id=${encodeURIComponent(postId)}` : ""}`,
  );

const VISITOR_KEY = "ankuaru-reader";

/** A random id this browser keeps, so unique readers can be counted without accounts. */
function visitorId() {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, id);
    return id;
  } catch {
    // Private mode or blocked storage: count this visit on its own.
    return crypto.randomUUID();
  }
}

/**
 * Reports a view (with how long it was read) or a share of a published story.
 * Best effort: it never throws, and `keepalive` lets it finish as the page closes.
 */
export function recordNewsEvent(
  postId: string,
  kind: "view" | "share",
  readSeconds?: number,
): void {
  try {
    void fetch(`${API_BASE_URL}/api/content/news/${encodeURIComponent(postId)}/events`, {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind,
        visitor: visitorId(),
        ...(readSeconds === undefined
          ? {}
          : { read_seconds: Math.min(7200, Math.round(readSeconds)) }),
      }),
    }).catch(() => undefined);
  } catch {
    // Reporting must never break reading.
  }
}

/* ------------------------------------------------------------------ */
/* Resources                                                           */
/* ------------------------------------------------------------------ */

export type ResourceType = "Guide" | "Report" | "Regulation" | "Video";

export type Resource = {
  id: string;
  title: string;
  type: ResourceType;
  /** A commodity id, or "all". */
  category_id: string;
  summary: string;
  body: string;
  link: string;
  status: "Draft" | "Published";
  /** Who supplied the document, e.g. a regulator or cooperative. */
  provider: string | null;
  /** "restricted": the body and link need an approved access request. */
  access: "open" | "restricted";
  created_at: string;
  updated_at: string;
};

export type ResourceInput = Omit<Resource, "id" | "created_at" | "updated_at">;

export type AccessStatus = "Pending" | "Approved" | "Rejected" | "Revoked";

/** A resource as the signed-in trader (or a visitor) may see it. */
export type PublicResource = Resource & {
  /** Where the trader's access request stands, if they made one. */
  access_status: AccessStatus | null;
  /** Not yet approved for this trader: the link (and, if restricted, the body) is withheld. */
  locked: boolean;
};

/** Published resources, for the public Resources page; sent with the session, if any. */
export async function fetchPublicResources(): Promise<PublicResource[]> {
  const response = await authorizedFetch("/api/content/resources");
  if (!response.ok) throw await apiError(response, "Unable to load resources");
  return (await response.json()) as PublicResource[];
}

/**
 * Asks the admins for access to a restricted resource. `email` is where the
 * resource is sent once approved; required when the account has none on file.
 */
export async function requestResourceAccess(
  id: string,
  reason: string,
  email?: string,
): Promise<{ id: string; status: AccessStatus }> {
  const response = await authorizedFetch(
    `/api/content/resources/${encodeURIComponent(id)}/access-requests`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(email ? { reason, email } : { reason }),
    },
  );
  if (!response.ok) throw await apiError(response, "Unable to send the request");
  return (await response.json()) as { id: string; status: AccessStatus };
}

/** An access request, as its trader or staff see it. */
export type ResourceAccessRequest = {
  id: string;
  resource_id: string;
  resource_title: string;
  resource_provider: string | null;
  reason: string;
  status: AccessStatus;
  decision_note: string | null;
  decided_at: string | null;
  /** Where the resource is emailed once approved. */
  delivery_email: string | null;
  /** When the approval email went out; null while unsent. */
  emailed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StaffAccessRequest = ResourceAccessRequest & {
  /** Why the last email attempt failed, if it did. */
  email_error: string | null;
  account_id: string;
  requester_name: string | null;
  requester_verified: boolean;
};

/** A trader's own request, with what they need to open an approved resource. */
export type MyResourceRequest = ResourceAccessRequest & {
  resource_type: ResourceType;
  resource_summary: string;
  /** The resource's file or page; empty until the request is approved. */
  resource_link: string;
};

/** The signed-in trader's own access requests, latest change first. */
export async function fetchMyResourceRequests(): Promise<MyResourceRequest[]> {
  const response = await authorizedFetch("/api/content/my-resource-requests");
  if (!response.ok) throw await apiError(response, "Unable to load your access requests");
  return (await response.json()) as MyResourceRequest[];
}

/** Where the signed-in trader's approved resources are emailed, if known. */
export async function fetchMyResourceEmail(): Promise<{ email: string | null }> {
  const response = await authorizedFetch("/api/content/my-resource-email");
  if (!response.ok) throw await apiError(response, "Unable to load your email");
  return (await response.json()) as { email: string | null };
}

/** Access requests in one status, for staff: pending ones oldest first. */
export const fetchResourceRequests = (status: AccessStatus) =>
  adminRequest<StaffAccessRequest[]>(
    `/api/content/admin/resource-requests?${new URLSearchParams({ status })}`,
  );

export const decideResourceRequest = (
  id: string,
  decision: "approve" | "reject",
  note: string | null,
) =>
  adminRequest<AccessEmailOutcome>(
    `/api/content/admin/resource-requests/${encodeURIComponent(id)}/decision`,
    { method: "POST", body: JSON.stringify({ decision, note }) },
  );

/** A decision or resend, with whether the resource was emailed. */
export type AccessEmailOutcome = {
  id: string;
  status: AccessStatus;
  emailed: boolean;
  email_error: string | null;
};

/** Emails an approved request's resource again, optionally to a corrected address. */
export const resendResourceEmail = (id: string, email: string | null) =>
  adminRequest<AccessEmailOutcome>(
    `/api/content/admin/resource-requests/${encodeURIComponent(id)}/resend`,
    { method: "POST", body: JSON.stringify({ email }) },
  );

/** Takes back approved access; the trader is told, with the note if given. */
export const revokeResourceAccess = (id: string, note: string | null) =>
  adminRequest<{ id: string; status: AccessStatus }>(
    `/api/content/admin/resource-requests/${encodeURIComponent(id)}/revoke`,
    { method: "POST", body: JSON.stringify({ note }) },
  );

export const fetchAdminResources = () => adminRequest<Resource[]>("/api/content/admin/resources");

export const createResource = (input: ResourceInput) =>
  adminRequest<Resource>("/api/content/admin/resources", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateResource = (id: string, input: ResourceInput) =>
  adminRequest<Resource>(`/api/content/admin/resources/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const deleteResource = (id: string) =>
  adminRequest<{ id: string; deleted: true }>(
    `/api/content/admin/resources/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );

/* ------------------------------------------------------------------ */
/* Story comments                                                      */
/* ------------------------------------------------------------------ */

export type NewsComment = {
  id: string;
  body: string;
  /** The author's display name, or "Anonymous". */
  author: string;
  anonymous: boolean;
  /** Whether the author commented without an account. */
  guest: boolean;
  /** Whether this reader (signed in, or this browser as a guest) wrote it. */
  mine: boolean;
  created_at: string;
};

const COMMENT_KEY = "ankuaru-comment-key";

/**
 * A random key this browser keeps, sent as X-Comment-Key, so a guest can see
 * and delete their own comments. Kept apart from the reader id used for counts.
 */
function commentKey() {
  try {
    const existing = localStorage.getItem(COMMENT_KEY);
    if (existing && /^[A-Za-z0-9-]{32,64}$/.test(existing)) return existing;
    const key = crypto.randomUUID();
    localStorage.setItem(COMMENT_KEY, key);
    return key;
  } catch {
    // Blocked storage: the comment can still be posted, just not deleted later.
    return crypto.randomUUID();
  }
}

const commentHeaders = () => ({ "X-Comment-Key": commentKey() });

/** A story's comments, oldest first; sent with the session and comment key to mark the reader's own. */
export async function fetchNewsComments(postId: string): Promise<NewsComment[]> {
  const response = await authorizedFetch(
    `/api/content/news/${encodeURIComponent(postId)}/comments`,
    { headers: commentHeaders() },
  );
  if (!response.ok) throw await apiError(response, "Comments could not be loaded");
  return (await response.json()) as NewsComment[];
}

export type NewsCommentInput = {
  body: string;
  anonymous: boolean;
  /** A guest's display name; ignored when signed in. */
  name?: string;
  /** Honeypot: always empty for people. */
  website?: string;
};

/** Posts a comment as the signed-in trader, or as a guest when signed out. */
export async function postNewsComment(postId: string, input: NewsCommentInput) {
  const response = await authorizedFetch(
    `/api/content/news/${encodeURIComponent(postId)}/comments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...commentHeaders() },
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) throw await apiError(response, "The comment could not be posted");
  return (await response.json()) as NewsComment;
}

/** Deletes the reader's own comment (or any, for staff). */
export async function deleteNewsComment(commentId: string) {
  const response = await authorizedFetch(`/api/content/comments/${encodeURIComponent(commentId)}`, {
    method: "DELETE",
    headers: commentHeaders(),
  });
  if (!response.ok) throw await apiError(response, "The comment could not be deleted");
  return (await response.json()) as { deleted: true };
}
