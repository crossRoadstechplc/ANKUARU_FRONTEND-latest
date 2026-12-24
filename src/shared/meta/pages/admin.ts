import type { PageMeta } from "../page-head";

export const adminMeta = {
  overview: {
    title: "Admin",
    description: "System admin dashboard for traders, listings, and moderation.",
    private: true,
  },
  users: { title: "Users · Admin", private: true },
  listings: { title: "Listings · Admin", private: true },
  moderation: { title: "Moderation · Admin", private: true },
  verification: { title: "Verification · Admin", private: true },
  inquiries: { title: "Inquiries · Admin", private: true },
  settings: { title: "Settings · Admin", private: true },
  content: { title: "Content Management · Admin", private: true },
  roles: { title: "Roles & permissions · Admin", private: true },
  activity: { title: "Activity log · Admin", private: true },
  interactions: { title: "Trader interactions · Admin", private: true },
  deals: { title: "Quotations and orders · Admin", private: true },
  alerts: { title: "Alerts · Admin", private: true },
  consumerPrices: { title: "Consumer prices · Admin", private: true },
  user: { title: "User · Admin", private: true },
} satisfies Record<string, PageMeta>;

/** Title metadata for an admin page: "<title> · Admin", kept out of search engines. */
export const adminPageMeta = (title: string): PageMeta => ({
  title: `${title} · Admin`,
  private: true,
});
