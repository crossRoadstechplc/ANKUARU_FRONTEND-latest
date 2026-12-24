import type { PageMeta } from "../page-head";

export const dashboardMeta = {
  overview: {
    title: "My dashboard",
    description: "View your listings and activity.",
    private: true,
  },
  listings: { title: "My listings", private: true },
  postListing: { title: "Create a listing", private: true },
  inquiries: { title: "Messages", private: true },
  inquiry: { title: "Conversation", private: true },
  quotations: { title: "My quotations", private: true },
  orders: { title: "Orders", private: true },
  order: { title: "Order", private: true },
  requestQuotations: { title: "Quotations on your request", private: true },
  saved: { title: "Saved", private: true },
  announcements: { title: "Announcements", private: true },
  myTenders: { title: "My tenders", private: true },
  myEvents: { title: "My events", private: true },
  myResources: { title: "My resources", private: true },
  activity: { title: "Activity", private: true },
  profile: { title: "Business profile", private: true },
  settings: { title: "Settings", private: true },
  alerts: { title: "Listing alerts", private: true },
  newAlert: { title: "New listing alert", private: true },
  editAlert: { title: "Edit listing alert", private: true },
} satisfies Record<string, PageMeta>;
