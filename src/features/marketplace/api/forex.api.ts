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

/** The legacy Ankuaru API publishes the banks' daily rates and allows cross-origin reads. */
const LEGACY_API_URL =
  import.meta.env["VITE_LEGACY_API_URL"] ?? "https://backend.ankuaru.com/api";

type LegacySnapshot = {
  id?: unknown;
  body?: unknown;
  source?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

function rate(value: unknown): number | null {
  const number = Number(value);
  return value !== null && value !== "" && Number.isFinite(number) && number > 0 && number <= 10_000
    ? number
    : null;
}

/** Turns the legacy feed into the same shape our API returns: the latest snapshot and the one before. */
export function parseLegacyBankForex(payload: unknown): BankForex {
  const rows: LegacySnapshot[] = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)
      ? (payload as { data: LegacySnapshot[] }).data
      : [];
  const dated = rows.filter(
    (row) => typeof row.createdAt === "string" && Number.isFinite(Date.parse(row.createdAt)),
  ) as (LegacySnapshot & { createdAt: string })[];
  const [latest, before] = dated.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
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

async function fetchLegacyBankForex(): Promise<BankForex> {
  const base = LEGACY_API_URL.endsWith("/") ? LEGACY_API_URL : `${LEGACY_API_URL}/`;
  const response = await fetch(new URL("Admin/getAllExchangeRates", base));
  if (!response.ok) throw await apiError(response, "Unable to load bank forex rates");
  return parseLegacyBankForex(await response.json());
}

/** Our API's saved snapshot; when it is unreachable or empty, read the legacy feed directly. */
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
    return await fetchLegacyBankForex();
  } catch (error) {
    throw primaryError ?? error;
  }
}
