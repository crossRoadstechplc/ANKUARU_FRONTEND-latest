import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export type AnnouncementAudience = "all" | "buyers" | "sellers" | "verified";

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  link: string | null;
  recipients: number;
  read_count: number;
  author: string | null;
  created_at: string;
};

export type AnnouncementInput = {
  title: string;
  body: string;
  audience: AnnouncementAudience;
  link: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Announcements request failed");
  return (await response.json()) as T;
}

export type AnnouncementPage = {
  items: Announcement[];
  total: number;
  page: number;
  page_size: number;
};

export const fetchAnnouncements = (page: number, pageSize: number) =>
  request<AnnouncementPage>(
    `/api/admin/announcements?${new URLSearchParams({ page: String(page), page_size: String(pageSize) })}`,
  );

export const publishAnnouncement = (input: AnnouncementInput) =>
  request<Announcement>("/api/admin/announcements", {
    method: "POST",
    body: JSON.stringify({ ...input, link: input.link.trim() || null }),
  });

export const withdrawAnnouncement = (id: string) =>
  request<{ id: string }>(`/api/admin/announcements/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
