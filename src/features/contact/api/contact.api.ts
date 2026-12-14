import { authHeaders } from "@/features/auth/lib/session";
import { API_BASE_URL, apiError, apiFetch } from "@/shared/api/client";

import type { ContactTopic } from "../data/topics";

export type ContactMessageInput = {
  topic: ContactTopic;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  message: string;
  /** Honeypot: hidden from people, so only bots fill it in. */
  website: string;
};

/** Sends a Contact us message; signed-in traders are linked to it. */
export async function sendContactMessage(input: ContactMessageInput) {
  const response = await apiFetch(`${API_BASE_URL}/api/contact`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Your message could not be sent");
}
