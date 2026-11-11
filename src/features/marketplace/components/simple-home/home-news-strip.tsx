import { useLanguage } from "@/shared/i18n/use-language";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { fetchPublicNews, HOME_CONTENT_LIMIT } from "@/features/admin/api/content.api";
import { formatNewsDate } from "@/features/marketplace/data/news";
import { queryKeys } from "@/shared/api/query-keys";

/** The three latest published stories; hidden when there is no news to show. */
export function HomeNewsStrip() {
  const { t } = useLanguage();
  const { data, error } = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicNews(HOME_CONTENT_LIMIT),
  });
  const latest = (data ?? [])
    .slice()
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);
  if (latest.length === 0 && !error) return null;

  return (
    <section className="mx-auto mt-16 max-w-6xl px-4 sm:mt-24 sm:px-5">
      <div className="mb-6 flex items-end justify-between gap-3 sm:mb-8">
        <h2 className="font-display text-2xl font-bold text-t-ink sm:text-4xl">
          {t("news.title")}
        </h2>
        <Link to="/news" className="text-sm font-semibold text-t-primary hover:underline">
          {t("news.all")}
        </Link>
      </div>
      {latest.length === 0 ? (
        <p role="alert" className="text-sm text-red-600">
          News could not be loaded: {error instanceof Error ? error.message : "Please try again."}
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {latest.map((item) => (
            <Link
              key={item.id}
              to="/news/$newsId"
              params={{ newsId: item.id }}
              className="block rounded-3xl bg-t-soft p-5 transition-transform sm:p-6 hover:-translate-y-1"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-t-primary">
                {item.category} · {formatNewsDate(item.publishedAt)}
              </p>
              <h3 className="mt-3 line-clamp-2 font-display text-xl font-bold text-t-ink">
                {item.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-sm text-t-muted">{item.summary}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
