/**
 * Base URL of the ANKUARU API; set VITE_API_URL to point elsewhere. Without it:
 * - in development, the browser calls this site's own /api, which the Vite dev
 *   server forwards to the local API (vite.config.ts), so the site works from
 *   any address, a phone on the LAN included;
 * - in a build without it, the API is on the same host at port 4000;
 * - on the server (SSR), the local API at port 4000.
 */
export const API_BASE_URL =
  import.meta.env["VITE_API_URL"] ??
  (typeof window === "undefined"
    ? "http://localhost:4000"
    : import.meta.env.DEV
      ? window.location.origin
      : `${window.location.protocol}//${window.location.hostname}:4000`);

import { currentLanguage, isMessageKey, translate } from "@/shared/i18n/translate";

/** A failed API response: the API's message, its error code and the HTTP status. */
export class ApiRequestError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

/**
 * The error to throw for a failed response, keeping its status for retry decisions.
 * Its message is in the interface language: a known error code is translated; in
 * English the API's own message, which can be more specific, is kept.
 */
export async function apiError(response: Response, fallback: string): Promise<ApiRequestError> {
  const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
  const key = body.error ? `api.${body.error}` : undefined;
  const english = currentLanguage() === "en";
  let message: string;
  if (english) {
    message = body.message ?? fallback;
  } else if (isMessageKey(key)) {
    message = translate(key);
  } else if (isMessageKey(fallback)) {
    message = translate(fallback);
  } else {
    message = translate(response.status >= 500 ? "api.internal_server_error" : "api.generic");
  }
  return new ApiRequestError(message, response.status, body.error);
}

/**
 * `fetch`, except that a request that never reached the API (offline, DNS, CORS)
 * fails with a readable, translated `ApiRequestError` (status 0) instead of the
 * browser's "Failed to fetch". Aborted requests still reject with their AbortError.
 */
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiRequestError(translate("api.network"), 0, "network");
  }
}
