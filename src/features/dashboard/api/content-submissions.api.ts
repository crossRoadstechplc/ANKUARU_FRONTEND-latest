import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { ContentDetails } from "@/features/admin/api/content.api";
import type { NewsItem } from "@/features/marketplace/data/news";
import { apiError } from "@/shared/api/client";

export type ContentSubmissionInput = ContentDetails & {
  kind: "Tender" | "Event";
  title: string;
  title_am?: string | null;
  summary: string;
  body: string;
  category: NewsItem["category"];
  source: string;
  image_url: string | null;
};

export type ContentSubmission = ContentSubmissionInput & {
  id: string;
  status: "Draft" | "Pending Review" | "Published" | "Rejected";
  created_at: string;
  published_at: string | null;
};

export async function fetchMyContentSubmissions(): Promise<ContentSubmission[]> {
  const response = await authorizedFetch("/api/content/submissions");
  if (!response.ok) throw await apiError(response, "Unable to load your submissions");
  return response.json();
}

export async function submitContent(input: ContentSubmissionInput): Promise<ContentSubmission> {
  const response = await authorizedFetch("/api/content/submissions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to submit for review");
  return response.json();
}
