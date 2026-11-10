/**
 * Sample marketplace data is opt-in: set `VITE_DEMO_DATA=true` (e.g. in `.env.local`).
 * Vite inlines the flag at build time, so production builds without it ship no sample records.
 */
export const DEMO_DATA_ENABLED = import.meta.env["VITE_DEMO_DATA"] === "true";

/** Every bundled sample record id starts with this prefix. */
export const DEMO_ID_PREFIX = "demo-";

export function isSampleRecordId(id: string) {
  return id.startsWith(DEMO_ID_PREFIX);
}
