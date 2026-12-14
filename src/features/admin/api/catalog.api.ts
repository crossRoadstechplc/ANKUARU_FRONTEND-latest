import { authorizedFetch } from "@/features/auth/api/auth.api";
import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";

export type CatalogProduct = {
  id: string;
  /** Stored on listings; never changes after the product is created. */
  key: string;
  name: string;
  name_am: string | null;
  sort_order: number;
  active: boolean;
  /** How the product is traded: Quintal, MT, kg, Bag or Piece. */
  unit: ProductUnit;
  description: string;
  /** Staff view only: listings that use the product. */
  listing_count?: number;
  /** Staff view only. */
  created_at?: string;
};

export const PRODUCT_UNITS = ["Quintal", "MT", "kg", "Bag", "Piece"] as const;
export type ProductUnit = (typeof PRODUCT_UNITS)[number];

export type CatalogCategory = {
  id: string;
  name: string;
  name_am: string | null;
  sort_order: number;
  active: boolean;
  products: CatalogProduct[];
};

export type NewProduct = {
  category_id: string;
  name: string;
  name_am?: string | null;
  unit?: ProductUnit;
  description?: string;
};
export type ProductChange = Partial<
  Pick<CatalogProduct, "name" | "name_am" | "sort_order" | "active" | "unit" | "description">
>;

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Catalog request failed");
  return (await response.json()) as T;
}

/** Active categories and products, for traders and the public market. */
export async function fetchCatalog(): Promise<CatalogCategory[]> {
  const response = await apiFetch(`${API_BASE_URL}/api/catalog`);
  if (!response.ok) throw await apiError(response, "Unable to load products");
  const body: unknown = await response.json();
  // Anything but a list means no usable catalog; callers fall back to built-in products.
  if (!Array.isArray(body)) throw new Error("Unable to load products");
  return body as CatalogCategory[];
}

/** Every category and product, retired ones too, with listing counts. */
export const fetchStaffCatalog = () => send<CatalogCategory[]>("/api/catalog/admin");

export const createProduct = (input: NewProduct) =>
  send<CatalogProduct>("/api/catalog/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateProduct = (id: string, change: ProductChange) =>
  send<CatalogProduct>(`/api/catalog/admin/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(change),
  });

export const deleteProduct = (id: string) =>
  send<{ id: string; deleted: true }>(`/api/catalog/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

/* ------------------------------------------------------------------ */
/* Attributes and their values                                         */
/* ------------------------------------------------------------------ */

export type AttributeInputType = "select" | "number" | "text";

export type AttributeValue = {
  id: string;
  property_id: string;
  key: string;
  name: string;
  name_am: string | null;
  /** Other spellings that mean the same, lower case. */
  aliases: string[];
  sort_order: number;
  active: boolean;
};

export type Attribute = {
  id: string;
  category_id: string;
  /** Null when it applies to every product in the category. */
  product_id: string | null;
  key: string;
  name: string;
  name_am: string | null;
  input_type: AttributeInputType;
  required: boolean;
  sort_order: number;
  active: boolean;
  values: AttributeValue[];
};

export type NewAttribute = {
  category_id: string;
  product_id?: string | null;
  name: string;
  input_type: AttributeInputType;
  required: boolean;
};

export const fetchAttributes = () => send<Attribute[]>("/api/catalog/admin/attributes");

export const createAttribute = (input: NewAttribute) =>
  send<Attribute>("/api/catalog/admin/attributes", { method: "POST", body: JSON.stringify(input) });

export const deleteAttribute = (id: string) =>
  send<{ id: string; deleted: true }>(`/api/catalog/admin/attributes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

export const createAttributeValue = (
  attributeId: string,
  input: { name: string; aliases: string[] },
) =>
  send<AttributeValue>(`/api/catalog/admin/attributes/${encodeURIComponent(attributeId)}/values`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const deleteAttributeValue = (id: string) =>
  send<{ id: string; deleted: true }>(`/api/catalog/admin/values/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

/* ------------------------------------------------------------------ */
/* Reference prices                                                    */
/* ------------------------------------------------------------------ */

export type MarketPrice = {
  id: string;
  product_id: string;
  price: number;
  currency: "ETB" | "USD";
  market: string;
  /** YYYY-MM-DD. */
  date: string;
  created_at: string;
};

export type NewMarketPrice = Omit<MarketPrice, "id" | "created_at">;

export const fetchPrices = () => send<MarketPrice[]>("/api/catalog/admin/prices");

export const createPrice = (input: NewMarketPrice) =>
  send<MarketPrice>("/api/catalog/admin/prices", { method: "POST", body: JSON.stringify(input) });

export const deletePrice = (id: string) =>
  send<{ id: string; deleted: true }>(`/api/catalog/admin/prices/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
