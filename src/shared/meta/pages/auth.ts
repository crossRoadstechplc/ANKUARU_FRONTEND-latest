import type { PageMeta } from "../page-head";

export const authMeta = {
  login: {
    title: "Sign in",
    description: "Sign in to manage your ANKUARU marketplace listings and inquiries.",
  },
  adminLogin: {
    title: "Admin sign in",
    description: "Restricted ANKUARU administration access.",
    private: true,
  },
} satisfies Record<string, PageMeta>;
