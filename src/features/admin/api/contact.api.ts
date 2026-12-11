import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export type ContactStatus = "New" | "Handled";

export type ContactMessage = {
  id: string;
  topic: string;
  name: string;
  email: string | null;
  phone: string | null;
  organisation: string | null;
  message: string;
  status: ContactStatus;
  handled_at: string | null;
  created_at: string;
  /** The trader who sent it, when they were signed in. */
  account_id: string | null;
  account_name: string | null;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Contact messages request failed");
  return (await response.json()) as T;
}

/** Messages in one status, newest first. */
export const fetchContactMessages = (status: ContactStatus) =>
  request<ContactMessage[]>(`/api/admin/contact-messages?${new URLSearchParams({ status })}`);

/** How many messages are still New (the menu badge). */
export const fetchNewContactCount = () =>
  request<{ count: number }>("/api/admin/contact-messages/count").then(({ count }) => count);

export const setContactMessageStatus = (id: string, status: ContactStatus) =>
  request<ContactMessage>(`/api/admin/contact-messages/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
