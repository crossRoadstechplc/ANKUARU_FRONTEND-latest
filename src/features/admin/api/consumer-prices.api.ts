import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { Page } from "@/features/admin/api/admin.api";
import { apiError } from "@/shared/api/client";

/** Staff management of the public consumer price board (fuel, food…). */

/** In board order; matches the backend's PRICE_GROUPS. */
export const PRICE_GROUPS = [
  "fuel",
  "food",
  "drinks",
  "household",
  "personal_care",
  "health",
  "clothing",
  "goods",
  "transport",
  "utilities",
  "communication",
  "housing",
  "education",
] as const;
export type PriceGroup = (typeof PRICE_GROUPS)[number];
export const PRICE_UNITS = [
  "litre",
  "kg",
  "quintal",
  "piece",
  "dozen",
  "month",
  "trip",
  "kwh",
  "cylinder",
  "pack",
  "bottle",
  "cup",
  "pair",
  "sack",
  "bundle",
  "gb",
  "minute",
  "km",
  "m3",
  "visit",
  "gram",
] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number];
export type PriceKind = "official" | "observed";
/** Only these groups have government-set prices: pump prices, tariffs and city fares. */
export const OFFICIAL_GROUPS: readonly PriceGroup[] = ["fuel", "transport", "utilities"];

export const GROUP_LABELS: Record<PriceGroup, string> = {
  fuel: "Fuel",
  food: "Food",
  drinks: "Drinks",
  household: "Household",
  personal_care: "Personal care",
  health: "Health",
  clothing: "Clothing",
  goods: "Goods and electronics",
  transport: "Transport",
  utilities: "Utilities",
  communication: "Phone and internet",
  housing: "Housing",
  education: "Education",
};

type Names = {
  name: string;
  name_am: string | null;
  name_om: string | null;
  name_ti: string | null;
};

export type PriceItem = Names & {
  id: string;
  group_id: PriceGroup;
  unit: PriceUnit;
  unit_size: number | null;
  note: string | null;
  image_url: string | null;
  active: boolean;
  sort_order: number;
  updated_at: string;
  price_count: number;
  latest_on: string | null;
};

export type PriceLocation = Names & {
  id: string;
  national: boolean;
  active: boolean;
  sort_order: number;
  price_count: number;
};

export type ConsumerPrice = {
  id: string;
  item_id: string;
  item_name: string;
  group_id: PriceGroup;
  unit: PriceUnit;
  location_id: string;
  location_name: string;
  kind: PriceKind;
  price: number;
  price_low: number | null;
  price_high: number | null;
  observed_on: string;
  source_name: string;
  source_url: string | null;
  note: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type LastPrice = {
  item_id: string;
  kind: PriceKind;
  price: number;
  price_low: number | null;
  price_high: number | null;
  observed_on: string;
  source_name: string;
  source_url: string | null;
  note: string | null;
};

export type PriceBatch = {
  location_id: string;
  observed_on: string;
  kind: PriceKind;
  source_name: string;
  source_url: string | null;
  rows: { item_id: string; price: number; price_low: number | null; price_high: number | null }[];
};
export type BatchResult = { created: number; corrected: number; unchanged: number };

export type PriceChange = Partial<{
  price: number;
  price_low: number | null;
  price_high: number | null;
  kind: PriceKind;
  observed_on: string;
  source_name: string;
  source_url: string | null;
  note: string | null;
}>;

export type ItemInput = Partial<Omit<Names, "name">> & {
  name: string;
  group_id: PriceGroup;
  unit: PriceUnit;
  unit_size?: number | null;
  note?: string | null;
  image_url?: string | null;
  active?: boolean;
  sort_order?: number;
};
export type LocationInput = Partial<Omit<Names, "name">> & {
  name: string;
  national?: boolean;
  active?: boolean;
  sort_order?: number;
};

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Admin request failed");
  return (await response.json()) as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export async function fetchConsumerPrices(
  filters: Record<string, string>,
  cursor?: string | null,
): Promise<Page<ConsumerPrice>> {
  const query = new URLSearchParams({ limit: "100" });
  for (const [key, value] of Object.entries(filters))
    if (value && value !== "all") query.set(key, value);
  if (cursor) query.set("cursor", cursor);
  const response = await authorizedFetch(`/api/admin/consumer-prices?${query}`);
  if (!response.ok) throw await apiError(response, "Prices could not be loaded");
  return {
    items: (await response.json()) as ConsumerPrice[],
    nextCursor: response.headers.get("x-next-cursor"),
  };
}

export const fetchLastPrices = (locationId: string) =>
  send<LastPrice[]>(
    `/api/admin/consumer-prices/last?location_id=${encodeURIComponent(locationId)}`,
  );
export const saveConsumerPrices = (batch: PriceBatch) =>
  send<BatchResult>("/api/admin/consumer-prices/batch", json("POST", batch));
export const updateConsumerPrice = (id: string, change: PriceChange) =>
  send<ConsumerPrice>(
    `/api/admin/consumer-prices/${encodeURIComponent(id)}`,
    json("PATCH", change),
  );
export const deleteConsumerPrice = (id: string) =>
  send<{ id: string }>(`/api/admin/consumer-prices/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

export const fetchPriceItems = () => send<PriceItem[]>("/api/admin/consumer-price-items");
export const createPriceItem = (input: ItemInput & { id?: string }) =>
  send<PriceItem>("/api/admin/consumer-price-items", json("POST", input));
export const updatePriceItem = (id: string, input: Partial<ItemInput>) =>
  send<PriceItem>(
    `/api/admin/consumer-price-items/${encodeURIComponent(id)}`,
    json("PATCH", input),
  );

export const fetchPriceLocations = () =>
  send<PriceLocation[]>("/api/admin/consumer-price-locations");
export const createPriceLocation = (input: LocationInput & { id?: string }) =>
  send<PriceLocation>("/api/admin/consumer-price-locations", json("POST", input));
export const updatePriceLocation = (id: string, input: Partial<LocationInput>) =>
  send<PriceLocation>(
    `/api/admin/consumer-price-locations/${encodeURIComponent(id)}`,
    json("PATCH", input),
  );
