import { SITE_NAME } from "./site";

/** The text for one page's <head>; every route reads its own from `pages/`. */
export type PageMeta = {
  /** Shown before " — ANKUARU" unless `fullTitle` is set. */
  title: string;
  /** Use `title` as the whole <title>, without the site name. */
  fullTitle?: boolean;
  description?: string;
  /** Social share text, when it should differ from the title and description. */
  share?: { title?: string; description?: string };
  /** Signed-in and admin pages are kept out of search results. */
  private?: boolean;
};

export function documentTitle(meta: Pick<PageMeta, "title" | "fullTitle">): string {
  return meta.fullTitle ? meta.title : `${meta.title} — ${SITE_NAME}`;
}

/** Builds the `head()` result for a route from its page meta. */
export function pageHead(meta: PageMeta) {
  const title = documentTitle(meta);
  const tags: Record<string, string>[] = [{ title }];
  if (meta.description) tags.push({ name: "description", content: meta.description });
  if (meta.private) tags.push({ name: "robots", content: "noindex, nofollow" });
  if (meta.share) {
    tags.push(
      { property: "og:title", content: meta.share.title ?? title },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    );
    const description = meta.share.description ?? meta.description;
    if (description) tags.push({ property: "og:description", content: description });
  }
  return { meta: tags };
}
