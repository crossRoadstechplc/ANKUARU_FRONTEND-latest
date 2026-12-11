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

/** The error to throw for a failed response, keeping its status for retry decisions. */
export async function apiError(response: Response, fallback: string): Promise<ApiRequestError> {
  const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
  return new ApiRequestError(body.message ?? body.error ?? fallback, response.status, body.error);
}
