import type { PageMeta } from "../page-head";

export const dashboardMeta = {
  overview: {
    title: "My dashboard",
    description: "View your listings and activity.",
    private: true,
  },
  listings: { title: "My IOIs & RFQs", private: true },
  postListing: { title: "Create a listing", private: true },
  inquiries: { title: "Inquiries", private: true },
  inquiry: { title: "Inquiry", private: true },
  saved: { title: "Saved", private: true },
  activity: { title: "Activity", private: true },
  profile: { title: "Business profile", private: true },
  settings: { title: "Settings", private: true },
} satisfies Record<string, PageMeta>;
