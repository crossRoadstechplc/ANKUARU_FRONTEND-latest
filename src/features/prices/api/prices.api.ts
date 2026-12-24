import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";

/** The public consumer price board: open to everyone, no sign-in. */

export type PriceGroup =
  | "fuel"
  | "food"
  | "drinks"
  | "household"
  | "personal_care"
  | "health"
  | "clothing"
  | "goods"
  | "transport"
  | "utilities"
  | "communication"
  | "housing"
  | "education";
export type PriceUnit =
  | "litre"
  | "kg"
  | "quintal"
  | "piece"
  | "dozen"
  | "month"
  | "trip"
  | "kwh"
  | "cylinder"
  | "pack"
  | "bottle"
  | "cup"
  | "pair"
  | "sack"
  | "bundle"
  | "gb"
  | "minute"
  | "km"
  | "m3"
  | "visit"
  | "gram";

export type Names = {
  name: string;
  name_am: string | null;
  name_om: string | null;
  name_ti: string | null;
};

export type BoardPlace = Names & { id: string; national: boolean };

export type LatestPrice = {
  kind: "official" | "observed";
  price: number;
  price_low: number | null;
  price_high: number | null;
  observed_on: string;
  source_name: string;
  source_url: string | null;
};

export type BoardItem = Names & {
  id: string;
  group_id: PriceGroup;
  unit: PriceUnit;
  unit_size: number | null;
  note: string | null;
  /** The item's photo, when staff added one. */
  image_url: string | null;
  location_id: string | null;
  /** The city has no price of its own; this is the national one. */
  from_national: boolean;
  latest: LatestPrice | null;
  previous: { price: number; observed_on: string } | null;
  history: { date: string; price: number }[];
  stale: boolean;
};

/** ETB per one unit of the currency, from the National Bank of Ethiopia. */
export type DisplayRate = { currency: string; rate: number; effective_at: string };

export type PriceBoard = {
  location: BoardPlace;
  locations: BoardPlace[];
  groups: PriceGroup[];
  items: BoardItem[];
  rates: DisplayRate[];
  updated_on: string | null;
};

export type ItemPrices = {
  item: Omit<
    BoardItem,
    "location_id" | "from_national" | "latest" | "previous" | "history" | "stale"
  >;
  since: string;
  locations: (BoardPlace & {
    latest: LatestPrice;
    history: { date: string; price: number }[];
    stale: boolean;
  })[];
  rates: DisplayRate[];
};

export async function fetchPriceBoard(location: string): Promise<PriceBoard> {
  const query = new URLSearchParams({ location });
  const response = await apiFetch(`${API_BASE_URL}/api/consumer-prices?${query}`);
  if (!response.ok) throw await apiError(response, "cprice.loadFailed");
  return (await response.json()) as PriceBoard;
}

export async function fetchItemPrices(itemId: string, months = 24): Promise<ItemPrices> {
  const response = await apiFetch(
    `${API_BASE_URL}/api/consumer-prices/items/${encodeURIComponent(itemId)}?months=${months}`,
  );
  if (!response.ok) throw await apiError(response, "cprice.loadFailed");
  return (await response.json()) as ItemPrices;
}
