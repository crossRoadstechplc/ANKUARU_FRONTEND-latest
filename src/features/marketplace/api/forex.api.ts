import { authorizedFetch } from "@/features/auth/api/auth.api";
import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";

export type BankForexRate = { bank: string; buying: number | null; selling: number | null };

export type BankForex = {
  base_currency: string;
  quote_currency: string;
  snapshot: {
    effective_at: string;
    synced_at: string;
    source: string;
    rates: BankForexRate[];
  } | null;
  /** The snapshot before, for each rate's change (missing on older API versions). */
  previous?: { effective_at: string; rates: BankForexRate[] } | null;
  /** The National Bank of Ethiopia's indicative USD/ETB rate, for reference. */
  official?: { source: string; rate: number; effective_at: string } | null;
};

/** One calendar day's rates (Addis Ababa date, "2026-11-19"). */
export type BankForexDay = {
  date: string;
  effective_at: string;
  /** Who published the day's rates (missing on older API versions). */
  source?: string;
  rates: BankForexRate[];
};

/**
 * Bank rates come only from our API, which copies them from the legacy site in the
 * nightly sync. Current rates and changes are public for all visitors.
 */
export async function fetchBankForex(): Promise<BankForex> {
  const response = await apiFetch(`${API_BASE_URL}/api/catalog/forex/latest`);
  if (!response.ok) throw await apiError(response, "Unable to load bank forex rates");
  return (await response.json()) as BankForex;
}

/** Members-only daily history: the last `days` days, or every day on record. */
export async function fetchBankForexHistory(days: number | "all" = "all"): Promise<BankForexDay[]> {
  const response = await authorizedFetch(`/api/catalog/forex/history?days=${days}`);
  if (!response.ok) throw await apiError(response, "Unable to load forex history");
  const data = (await response.json()) as { days?: BankForexDay[] };
  return data.days ?? [];
}
