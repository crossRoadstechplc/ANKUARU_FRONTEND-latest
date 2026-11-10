/**
 * Base URL of the ANKUARU API; set VITE_API_URL to point elsewhere. Without
 * it, the API is on the same host the site was opened from, at port 4000, so
 * opening http://192.168.1.20:8080 on a phone calls http://192.168.1.20:4000
 * rather than the phone's own "localhost".
 */
export const API_BASE_URL =
  import.meta.env["VITE_API_URL"] ??
  (typeof window === "undefined"
    ? "http://localhost:4000"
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
