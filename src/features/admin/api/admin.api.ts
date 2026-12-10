import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { InquiryRecord, ListingRecord } from "@/features/marketplace/api/marketplace.api";
import type { AccountRole, Permission, StaffRole, TraderRole } from "@/features/admin/lib/roles";
import { apiError } from "@/shared/api/client";

export type AdminOverview = {
  traders: number;
  active_listings: number;
  pending_review: number;
  /** Sell offers waiting for review. */
  pending_offers: number;
  /** Buy inquiries (requests) waiting for review. */
  pending_inquiries: number;
  flagged: number;
  open_inquiries: number;
  pending_verifications: number;
};

export type AdminTrader = {
  id: string;
  display_name: string;
  role: "buyer" | "seller" | "both";
  verified: boolean;
  status: "Active" | "Pending" | "Suspended";
  active_listings: number;
  last_active: string;
};

export type VerificationRequest = {
  id: string;
  trader_id: string;
  trader_name: string;
  verification_type: "individual" | "business";
  details: Record<string, string>;
  document_summary: string;
  status: "Pending" | "Approved" | "Declined";
  created_at: string;
};

export type AdminInquiry = Omit<InquiryRecord, "listing_id" | "message" | "created_at"> & {
  listing_reference: string;
  received_at: string;
};

export type PlatformSetting = {
  setting_key: "marketplace" | "notifications";
  setting_value: Record<string, boolean>;
  updated_at: string;
};

/** An account or imported, unclaimed profile as shown in the admin users list. */
export type AdminUser = {
  id: string;
  email: string | null;
  display_name: string;
  role: TraderRole;
  account_role: AccountRole | null;
  has_account: boolean;
  verified: boolean;
  status: "Active" | "Pending" | "Suspended";
  created_at: string;
  active_listings: number;
  last_sign_in_at: string | null;
  /** Imported profiles only: the phone number that claims it on sign-up. */
  claim_phone?: string | null;
  /** Imported profiles only: true when no usable phone can claim it. */
  claim_blocked?: boolean | null;
};

export type AdminUserFilters = {
  q?: string | undefined;
  /** One role, or "staff" for every staff role. */
  account_role?: Exclude<AdminUser["account_role"], null> | "staff" | undefined;
  status?: AdminUser["status"] | undefined;
  profile?: "unclaimed" | undefined;
};

export type CreateTraderInput = {
  phone: string;
  display_name: string;
  city?: string | undefined;
  role: AdminUser["role"];
};

export type Page<T> = {
  items: T[];
  nextCursor: string | null;
  totalCount?: number;
  totalListings?: number;
};

/** The signed-in staff member's role and what it may do. */
export type AdminAccess = { id: string; role: StaffRole; permissions: Permission[] };

export type RoleSummary = {
  role: StaffRole;
  label: string;
  description: string;
  /** False for super admins, who always hold every permission. */
  configurable: boolean;
  permissions: Permission[];
  member_count: number;
};

export type PermissionInfo = {
  key: Permission;
  label: string;
  description: string;
  group: string;
  /** Only super admins hold it; it cannot be given to other roles. */
  reserved: boolean;
};

export type RolesOverview = { roles: RoleSummary[]; permissions: PermissionInfo[] };

/** Admin requests carry the signed-in administrator's session. */
async function send(path: string, init?: RequestInit) {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Admin request failed");
  return response;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  return (await (await send(path, init)).json()) as T;
}

export const fetchAdminOverview = () => request<AdminOverview>("/api/admin/overview");
/** A listing as staff see it: its owner's standing and the last review. */
export type AdminListing = ListingRecord & {
  owner_status: "Active" | "Pending" | "Suspended" | null;
  reviewed_by: string | null;
  /** Opens of the public detail page. */
  views: number;
};

/** A listing staff post for a trader; same fields as a trader's own post. */
export type NewAdminListing = {
  owner_id: string;
  status: "Active" | "Pending Review";
  intent: "sell" | "buy";
  category: string;
  product: string;
  quantity?: string | null;
  price_amount?: number | null;
  price_currency?: string;
  region?: string | null;
  description?: string | null;
};

/** Filters, search, sort and page for the staff listing tables. */
export type AdminListingSearch = {
  intent?: "buy" | "sell" | undefined;
  status?: string | undefined;
  category?: string | undefined;
  q?: string | undefined;
  sort?: string | undefined;
  dir?: "asc" | "desc" | undefined;
  page?: number | undefined;
  page_size?: number | undefined;
};

export type AdminListingPage = {
  items: AdminListing[];
  /** Listings matching the filters and search, on every page. */
  total: number;
  page: number;
  page_size: number;
};

/** The most rows the search endpoint returns at once. */
export const ADMIN_LISTING_MAX_PAGE = 100;

/** One page of listings, filtered, searched and sorted by the API. */
export function fetchAdminListingPage(search: AdminListingSearch) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(search))
    if (value !== undefined && value !== "") query.set(key, String(value));
  return request<AdminListingPage>(`/api/admin/listings/search?${query}`);
}

/** Posts a listing on a trader's behalf. */
export const createAdminListing = (input: NewAdminListing) =>
  request<AdminListing>("/api/admin/listings", { method: "POST", body: JSON.stringify(input) });

/** Deletes a listing nobody has inquired about. */
export const deleteAdminListing = (id: string) =>
  request<{ id: string; deleted: true }>(`/api/admin/listings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

/** Listings newest first (one page of at most 100), optionally in one status such as "Pending Review". */
export const fetchAdminListings = (status?: string, limit = 100) => {
  const query = new URLSearchParams({ limit: String(limit) });
  if (status) query.set("status", status);
  return request<AdminListing[]>(`/api/admin/listings?${query}`);
};

/** Puts a listing awaiting review on the market. */
export const approveAdminListing = (id: string) =>
  request<AdminListing>(`/api/admin/listings/${encodeURIComponent(id)}/approve`, {
    method: "POST",
  });

/** Declines a listing awaiting review; the owner sees `reason`. */
export const rejectAdminListing = (id: string, reason: string) =>
  request<AdminListing>(`/api/admin/listings/${encodeURIComponent(id)}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
export const fetchAdminTraders = () => request<AdminTrader[]>("/api/admin/traders");
export const fetchAdminVerifications = () =>
  request<VerificationRequest[]>("/api/admin/verifications");
export const fetchAdminInquiries = () => request<AdminInquiry[]>("/api/admin/inquiries");
export const fetchAdminSettings = () => request<PlatformSetting[]>("/api/admin/settings");

export const updateAdminListingStatus = (id: string, status: string) =>
  request<ListingRecord>(`/api/admin/listings/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const updateAdminTrader = (
  id: string,
  update: Partial<Pick<AdminTrader, "status" | "verified">>,
) =>
  request<AdminTrader>(`/api/admin/traders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(update),
  });

export const reviewVerification = (id: string, status: "Approved" | "Declined") =>
  request<VerificationRequest>(`/api/admin/verifications/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const updateAdminInquiryStatus = (
  id: string,
  status: "New" | "Responded" | "Resolved" | "Closed",
) =>
  request<InquiryRecord>(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

/** One page of accounts, newest first; pass the previous page's cursor for the next. */
export async function fetchAdminUsers(
  filters: AdminUserFilters,
  cursor?: string | null,
): Promise<Page<AdminUser>> {
  const query = new URLSearchParams({ limit: "25" });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  if (cursor) query.set("cursor", cursor);
  const response = await send(`/api/admin/users?${query}`);
  return {
    items: (await response.json()) as AdminUser[],
    nextCursor: response.headers.get("x-next-cursor"),
    ...(response.headers.has("x-total-count")
      ? { totalCount: Number(response.headers.get("x-total-count")) }
      : {}),
    ...(response.headers.has("x-listings-count")
      ? { totalListings: Number(response.headers.get("x-listings-count")) }
      : {}),
  };
}

export type ActivityArea =
  "listings" | "content" | "kyc" | "users" | "staff" | "catalog" | "settings" | "inquiries";

/** One staff action from the audit trail. */
export type ActivityEvent = {
  id: string;
  action: string;
  target_type: string;
  target_id: string;
  /** A post title, listing reference or trader name, when the target still exists. */
  target_label: string | null;
  actor_id: string;
  actor_name: string | null;
  actor_email: string | null;
  created_at: string;
};

/** One trader as staff see them: profile, sign-in, imported profile, listings, inquiries, KYC. */
export type AdminUserOverview = {
  profile: {
    id: string;
    display_name: string;
    business_name: string | null;
    phone: string | null;
    phone_verified: boolean;
    city: string | null;
    role: TraderRole;
    status: AdminUser["status"];
    verified: boolean;
    verification_tier: "registered" | "individual" | "business";
    created_at: string;
    email: string | null;
    account_role: AccountRole | null;
    has_account: boolean;
    account_created_at: string | null;
    last_sign_in_at: string | null;
    telegram_username: string | null;
    has_telegram: boolean;
  };
  legacy: {
    source_id: string;
    claimed_at: string | null;
    claim_phone: string | null;
    claim_blocked: boolean;
    imported_at: string;
  } | null;
  listings: {
    total: number;
    active: number;
    recent: {
      id: string;
      reference: string;
      intent: "buy" | "sell";
      product: string;
      category: string;
      status: string;
      created_at: string;
    }[];
  };
  inquiries: {
    received: number;
    sent: number;
    recent: {
      id: string;
      status: string;
      created_at: string;
      received: boolean;
      listing_reference: string;
      listing_product: string;
      counterpart_name: string | null;
    }[];
  };
  verification_requests: {
    id: string;
    type: "individual" | "business";
    status: "Pending" | "Approved" | "Declined";
    created_at: string;
    reviewed_at: string | null;
  }[];
  staff_actions: { id: string; action: string; created_at: string; actor_name: string | null }[];
};

export const fetchAdminUserOverview = (id: string) =>
  request<AdminUserOverview>(`/api/admin/users/${encodeURIComponent(id)}/overview`);

/** Staff actions, newest first, a page at a time. */
export async function fetchAdminActivity(
  area: ActivityArea | "all",
  cursor?: string | null,
): Promise<Page<ActivityEvent>> {
  const query = new URLSearchParams({ limit: "100" });
  if (area !== "all") query.set("area", area);
  if (cursor) query.set("cursor", cursor);
  const response = await send(`/api/admin/activity?${query}`);
  return {
    items: (await response.json()) as ActivityEvent[],
    nextCursor: response.headers.get("x-next-cursor"),
  };
}

/** One trader-to-trader interaction: a contact about a listing, or a later status change. */
export type InteractionEvent = {
  id: string;
  kind: "contacted" | "status_changed";
  from_status: string | null;
  to_status: string;
  created_at: string;
  inquiry_id: string;
  current_status: string;
  actor_id: string;
  actor_name: string | null;
  actor_phone: string | null;
  /** True when a staff member, not one of the two traders, changed the status. */
  by_staff: boolean;
  counterpart_id: string | null;
  counterpart_name: string | null;
  counterpart_phone: string | null;
  buyer_id: string;
  buyer_name: string | null;
  seller_id: string;
  seller_name: string | null;
  listing_id: string;
  listing_reference: string;
  listing_product: string;
  listing_intent: "buy" | "sell";
};

export type InteractionKind = InteractionEvent["kind"];

/** Trader-to-trader interactions, newest first; `trader` limits them to one trader. */
export async function fetchAdminInteractions(
  filters: { kind?: InteractionKind | "all"; trader?: string },
  cursor?: string | null,
): Promise<Page<InteractionEvent>> {
  const query = new URLSearchParams({ limit: "100" });
  if (filters.kind && filters.kind !== "all") query.set("kind", filters.kind);
  if (filters.trader) query.set("trader", filters.trader);
  if (cursor) query.set("cursor", cursor);
  const response = await send(`/api/admin/interactions?${query}`);
  return {
    items: (await response.json()) as InteractionEvent[],
    nextCursor: response.headers.get("x-next-cursor"),
  };
}

/** Gives a registered account a staff role (or changes it), found by email or id. */
export const setStaffRole = (target: { email: string } | { user_id: string }, role: StaffRole) =>
  request<AdminUser>("/api/admin/admins", {
    method: "POST",
    body: JSON.stringify({ ...target, role }),
  });

export const createAdminTrader = (input: CreateTraderInput) =>
  request<AdminUser>("/api/admin/users", { method: "POST", body: JSON.stringify(input) });

/** Sets the phone number that claims an imported profile when its owner registers. */
export const setLegacyClaimPhone = (userId: string, phone: string) =>
  request<{ id: string; claim_phone: string; status: AdminUser["status"] | null }>(
    `/api/admin/users/${encodeURIComponent(userId)}/claim-phone`,
    { method: "POST", body: JSON.stringify({ phone }) },
  );

/** Merges an imported profile and its listings into the account with this email. */
export const linkLegacyProfile = (userId: string, email: string) =>
  request<{ user: AdminUser; moved_listings: number }>(
    `/api/admin/users/${encodeURIComponent(userId)}/link-account`,
    { method: "POST", body: JSON.stringify({ email }) },
  );

/** Returns a staff account to a regular trader account. */
export const revokeStaffRole = (userId: string) =>
  request<AdminUser>(`/api/admin/admins/${encodeURIComponent(userId)}`, { method: "DELETE" });

export const updateAdminSetting = (key: PlatformSetting["setting_key"], value: object) =>
  request<PlatformSetting>(`/api/admin/settings/${key}`, {
    method: "PATCH",
    body: JSON.stringify({ value }),
  });

export const fetchAdminAccess = () => request<AdminAccess>("/api/admin/access");
export const fetchRoles = () => request<RolesOverview>("/api/admin/roles");

/** Replaces what a configurable staff role may do. */
export const updateRolePermissions = (role: StaffRole, permissions: Permission[]) =>
  request<RoleSummary>(`/api/admin/roles/${role}`, {
    method: "PUT",
    body: JSON.stringify({ permissions }),
  });
