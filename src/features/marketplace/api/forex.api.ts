import { API_BASE_URL, apiError } from "@/shared/api/client";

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
};

/** One calendar day's rates (Addis Ababa date, "2026-11-19"). */
export type BankForexDay = { date: string; effective_at: string; rates: BankForexRate[] };

/** The legacy Ankuaru API publishes the banks' daily rates and allows cross-origin reads. */
const LEGACY_API_URL = import.meta.env["VITE_LEGACY_API_URL"] ?? "https://backend.ankuaru.com/api";

type LegacySnapshot = {
  id?: unknown;
  body?: unknown;
  source?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

type DatedSnapshot = LegacySnapshot & { createdAt: string };

const addisDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Addis_Ababa",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function rate(value: unknown): number | null {
  const number = Number(value);
  return value !== null && value !== "" && Number.isFinite(number) && number > 0 && number <= 10_000
    ? number
    : null;
}

/** The feed's rows that carry a valid date, newest first. */
function legacyRows(payload: unknown): DatedSnapshot[] {
  const rows: LegacySnapshot[] = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)
      ? (payload as { data: LegacySnapshot[] }).data
      : [];
  return rows
    .filter(
      (row): row is DatedSnapshot =>
        typeof row.createdAt === "string" && Number.isFinite(Date.parse(row.createdAt)),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function snapshotRates(value: unknown): BankForexRate[] {
  let body = value;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return [];
    }
  }
  if (!body || typeof body !== "object") return [];
  return Object.entries(body as Record<string, { buyPrice?: unknown; sellPrice?: unknown } | null>)
    .filter(([bank]) => bank.trim() && bank.toLowerCase() !== "average")
    .map(([bank, entry]) => ({
      bank,
      buying: rate(entry?.buyPrice),
      selling: rate(entry?.sellPrice),
    }))
    .sort((a, b) => a.bank.localeCompare(b.bank));
}

/** Turns the legacy feed into the same shape our API returns: the latest snapshot and the one before. */
export function parseLegacyBankForex(payload: unknown): BankForex {
  const [latest, before] = legacyRows(payload);
  const rates = latest ? snapshotRates(latest.body) : [];
  const previousRates = before ? snapshotRates(before.body) : [];
  return {
    base_currency: "USD",
    quote_currency: "ETB",
    snapshot:
      latest && rates.length
        ? {
            effective_at: latest.createdAt,
            synced_at: new Date().toISOString(),
            source: (typeof latest.source === "string" && latest.source.trim()) || "ANKUARU",
            rates,
          }
        : null,
    previous:
      before && previousRates.length
        ? { effective_at: before.createdAt, rates: previousRates }
        : null,
  };
}

/** The legacy feed as daily history: one snapshot per Addis Ababa day (its latest), oldest first. */
export function parseLegacyForexHistory(payload: unknown, days: number): BankForexDay[] {
  const since = Date.now() - days * 86_400_000;
  const byDay = new Map<string, BankForexDay>();
  // Oldest first, so a later snapshot on the same day replaces an earlier one.
  for (const row of legacyRows(payload).reverse()) {
    if (Date.parse(row.createdAt) < since) continue;
    const rates = snapshotRates(row.body);
    if (!rates.length) continue;
    const date = addisDay.format(new Date(row.createdAt));
    byDay.set(date, { date, effective_at: row.createdAt, rates });
  }
  return [...byDay.values()];
}

async function fetchLegacyFeed(): Promise<unknown> {
  const base = LEGACY_API_URL.endsWith("/") ? LEGACY_API_URL : `${LEGACY_API_URL}/`;
  const response = await fetch(new URL("Admin/getAllExchangeRates", base));
  if (!response.ok) throw await apiError(response, "Unable to load bank forex rates");
  return response.json();
}

/** Our API's saved snapshot; when it is unreachable or empty, the legacy feed directly. */
export async function fetchBankForex(): Promise<BankForex> {
  let primaryError: unknown;
  try {
    const response = await fetch(`${API_BASE_URL}/api/catalog/forex/latest`);
    if (!response.ok) throw await apiError(response, "Unable to load bank forex rates");
    const data = (await response.json()) as BankForex;
    if (data.snapshot) return data;
  } catch (error) {
    primaryError = error;
  }
  try {
    return parseLegacyBankForex(await fetchLegacyFeed());
  } catch (error) {
    throw primaryError ?? error;
  }
}

/** Up to `days` of daily rates: our API's saved history, or the legacy feed when that is unavailable. */
export async function fetchBankForexHistory(days = 365): Promise<BankForexDay[]> {
  let primaryError: unknown;
  try {
    const response = await fetch(`${API_BASE_URL}/api/catalog/forex/history?days=${days}`);
    if (!response.ok) throw await apiError(response, "Unable to load forex history");
    const data = (await response.json()) as { days?: BankForexDay[] };
    if (data.days?.length) return data.days;
  } catch (error) {
    primaryError = error;
  }
  try {
    return parseLegacyForexHistory(await fetchLegacyFeed(), days);
  } catch (error) {
    throw primaryError ?? error;
  }
}
