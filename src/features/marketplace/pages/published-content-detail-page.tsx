import { Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, ChevronRight, FileText } from "lucide-react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import type { NewsItem } from "@/features/marketplace/data/news";
import { formatNewsDate } from "@/features/marketplace/data/news";

export function PublishedContentDetailPage({
  item,
  kind,
}: {
  item: NewsItem;
  kind: "tender" | "event";
}) {
  const isTender = kind === "tender";
  const listPath = isTender ? "/tenders" : "/events";
  const label = isTender ? "Tender" : "Event";
  const Icon = isTender ? FileText : CalendarDays;
  const paragraphs = (item.body ?? "").split(/\n\s*\n/).filter((paragraph) => paragraph.trim());

  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-5 sm:pt-8">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1 text-sm text-t-muted"
        >
          <Link to="/" className="hover:text-t-primary">
            Home
          </Link>
          <ChevronRight className="h-4 w-4" aria-hidden />
          <Link to={listPath} className="hover:text-t-primary">
            {label}s
          </Link>
          <ChevronRight className="h-4 w-4" aria-hidden />
          <span className="truncate text-t-ink">{item.title}</span>
        </nav>

        <article className="mt-6">
          <header>
            <div className="flex flex-wrap items-center gap-2 text-sm text-t-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-t-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-t-primary">
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-4 w-4" aria-hidden />
                <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold leading-snug text-t-ink sm:text-3xl">
              {item.title}
            </h1>
            <p className="mt-2 text-sm text-t-muted">Published by {item.source}</p>
          </header>

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              {item.imageUrl ? (
                <div className="overflow-hidden rounded-3xl shadow-[var(--ank-elev)]">
                  <img src={item.imageUrl} alt="" className="max-h-[28rem] w-full object-cover" />
                </div>
              ) : null}
              <div className="mt-6 rounded-3xl border-l-4 border-t-primary bg-t-soft/60 px-6 py-5">
                <p className="text-xs font-bold uppercase tracking-wide text-t-primary">Overview</p>
                <p className="mt-2 text-lg leading-8 text-t-ink">{item.summary}</p>
              </div>

              {paragraphs.length > 0 && (
                <div className="mt-8 space-y-5 text-[17px] leading-8 text-t-ink/85">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-wrap">
                      {paragraph}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <aside className="space-y-5 lg:sticky lg:top-20">
              <section className="rounded-3xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)]">
                <h2 className="font-display text-lg font-bold text-t-ink">{label} details</h2>
                <dl className="mt-4 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs text-t-muted">Published by</dt>
                    <dd className="mt-1 text-t-ink">{item.source}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-t-muted">Category</dt>
                    <dd className="mt-1 text-t-ink">{item.category}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-t-muted">Published</dt>
                    <dd className="mt-1 text-t-ink">{formatNewsDate(item.publishedAt)}</dd>
                  </div>
                </dl>
              </section>
            </aside>
          </div>
        </article>

        <div className="mt-12">
          <Link
            to={listPath}
            className="inline-flex items-center gap-2 rounded-full border border-t-border bg-t-surface px-5 py-2.5 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to all {label.toLowerCase()}s
          </Link>
        </div>
      </main>
    </MarketplaceShell>
  );
}
