import { Link } from "@tanstack/react-router";

import { marketInsights } from "@/features/marketplace/data/news";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function HomeInsights() {
  // Hide the section until there is something to read.
  if (marketInsights.length === 0) return null;

  return (
    <section
      id="news"
      aria-labelledby="market-insights-heading"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="market-insights-heading"
          className="text-2xl font-bold tracking-tight text-t-ink sm:text-3xl"
        >
          Market insights
        </h2>
        <Link to="/news" className="text-sm font-semibold text-t-primary hover:underline">
          View all insights →
        </Link>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {marketInsights.map((insight) => (
          <article
            key={insight.id}
            aria-labelledby={`home-${insight.id}`}
            className="flex min-w-0 overflow-hidden rounded-xl border border-t-border bg-t-surface"
          >
            {insight.imageUrl && (
              <img
                src={insight.imageUrl}
                alt=""
                width={1536}
                height={1024}
                loading="lazy"
                decoding="async"
                className="h-24 w-28 shrink-0 object-cover sm:w-32"
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col p-3">
              <time dateTime={insight.publishedAt} className="text-xs font-semibold text-t-primary">
                {insight.category} · {dateFormat.format(new Date(insight.publishedAt))}
              </time>
              <time dateTime={insight.publishedAt} className="sr-only">
                {dateFormat.format(new Date(insight.publishedAt))}
              </time>
              <h3
                id={`home-${insight.id}`}
                className="mt-1 text-sm font-bold leading-snug text-t-ink"
              >
                <Link
                  to="/news"
                  search={{ category: insight.category }}
                  hash={insight.id}
                  className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
                >
                  {insight.title}
                </Link>
              </h3>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
