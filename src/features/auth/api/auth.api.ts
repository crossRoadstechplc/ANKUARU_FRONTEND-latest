import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";
import {
  authHeaders,
  clearSession,
  readSession,
  saveSession,
  type AccountUser,
} from "@/features/auth/lib/session";
import { useSessionStore } from "@/features/auth/stores/session-store";

type SessionResponse = {
  user: AccountUser;
  access_token: string;
  expires_at: string;
};

export type PhoneOtpResponse = {
  phone: string;
  expires_at: string;
  development_code?: string;
};

async function startSession(path: string, body: object, fallback: string) {
  const response = await apiFetch(`${API_BASE_URL}/api/auth/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await apiError(response, fallback);
  const result = (await response.json()) as SessionResponse;
  saveSession({ token: result.access_token, expiresAt: result.expires_at, user: result.user });
  return result.user;
}

/** Email and password sign-in: the admin portal only. */
export function signIn(email: string, password: string) {
  return startSession("login", { email, password }, "Unable to sign in");
}

/** Trader sign-in with the code sent to their phone; a new number gets an account. */
export function phoneSignIn(phone: string, phoneOtp: string) {
  return startSession("phone-login", { phone, phone_otp: phoneOtp }, "Unable to sign in");
}

/** Trader sign-in with their phone number and PIN. */
export function pinSignIn(phone: string, pin: string) {
  return startSession("pin-login", { phone, pin }, "Unable to sign in");
}

/**
 * How this number signs in: "pin" once its PIN is set, otherwise "code" (an SMS
 * code: the first time, or after too many wrong PINs). `phone` comes back normalised.
 */
export async function fetchPhoneSignInMethod(phone: string) {
  const response = await apiFetch(`${API_BASE_URL}/api/auth/phone-method`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone }),
  });
  if (!response.ok) throw await apiError(response, "Unable to check this phone number");
  return (await response.json()) as { phone: string; method: "pin" | "code" };
}

/** Sets or replaces the signed-in trader's 6-digit sign-in PIN. */
export async function setPin(pin: string) {
  const response = await authorizedFetch("/api/auth/pin", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pin }),
  });
  if (!response.ok) throw await apiError(response, "Unable to save your PIN");
  const { user } = (await response.json()) as { user: AccountUser };
  useSessionStore.getState().updateUser(user);
  return user;
}

export async function requestPhoneOtp(phone: string): Promise<PhoneOtpResponse> {
  const response = await apiFetch(`${API_BASE_URL}/api/auth/phone-otp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone }),
  });
  if (!response.ok) throw await apiError(response, "Unable to send a phone verification code");
  return (await response.json()) as PhoneOtpResponse;
}

export async function verifyPhoneOtp(phone: string, phoneOtp: string) {
  const response = await authorizedFetch("/api/auth/phone-otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone, phone_otp: phoneOtp }),
  });
  if (!response.ok) throw await apiError(response, "Unable to verify phone number");
  const { user } = (await response.json()) as { user: AccountUser };
  useSessionStore.getState().updateUser(user);
  return user;
}

/** Saves the editable trader profile fields supported by the API. */
export async function updateProfile(input: Pick<AccountUser, "display_name" | "role" | "city">) {
  const response = await authorizedFetch("/api/auth/me", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to update your profile");
  const { user } = (await response.json()) as { user: AccountUser };
  useSessionStore.getState().updateUser(user);
  return user;
}

/** Ends the session locally even when the API cannot be reached. */
export async function signOut() {
  const headers = authHeaders();
  clearSession();
  if (!headers["authorization"]) return;
  await fetch(`${API_BASE_URL}/api/auth/logout`, { method: "POST", headers }).catch(() => {});
}

/**
 * Re-reads the signed-in account, so role and status changes show without signing in
 * again. For traders the API also renews the session, and its new expiry is kept here.
 */
export async function refreshAccount() {
  if (!readSession()) return null;
  const response = await authorizedFetch("/api/auth/me");
  if (!response.ok) return null;
  const { user, expires_at } = (await response.json()) as {
    user: AccountUser;
    expires_at?: string;
  };
  useSessionStore.getState().updateUser(user);
  if (expires_at) useSessionStore.getState().renew(expires_at);
  return user;
}

/**
 * `fetch` against the API with the session's Bearer token. The session is cleared
 * (and the UI signs out) only when the API confirms it was revoked or expired: a
 * stray 401 from one endpoint is checked against /api/auth/me first.
 */
export async function authorizedFetch(path: string, init: RequestInit = {}) {
  const session = readSession();
  const headers = { ...authHeaders(), ...(init.headers as Record<string, string> | undefined) };
  const response = await apiFetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (response.status === 401 && session && (await sessionRejected(path, session.token))) {
    // Another sign-in may have replaced it meanwhile; only clear the one that failed.
    if (readSession()?.token === session.token) clearSession();
  }
  return response;
}

/** Whether the API no longer accepts `token`; a network failure is not a rejection. */
async function sessionRejected(path: string, token: string) {
  if (path === "/api/auth/me") return true;
  try {
    const check = await apiFetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
    });
    return check.status === 401;
  } catch {
    return false;
  }
}
