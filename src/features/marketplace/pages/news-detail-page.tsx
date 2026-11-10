import { getRouteApi, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  ExternalLink,
  Link2,
  Newspaper,
  Store,
  Tag,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { recordNewsEvent } from "@/features/admin/api/content.api";

import { useSession } from "@/features/auth/hooks/use-session";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { formatNewsDate, type NewsCategory, type NewsItem } from "@/features/marketplace/data/news";
import { formatPostedAgo } from "@/features/marketplace/lib/commodity-labels";

const route = getRouteApi("/news_/$newsId");

const CATEGORY_EMOJI: Record<NewsCategory, string> = {
  Market: "📈",
  Origins: "🌱",
  Platform: "🧭",
  Export: "🚢",
  Policy: "📜",
};

function readingMinutes(item: NewsItem) {
  const words = `${item.summary} ${item.body ?? ""}`.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

function fullDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
}

/** One story with everything known about it, ways to share it, and what to read next. */
export function NewsDetailPage() {
  const { item, all } = route.useLoaderData();
  useReadTracking(item.id);
  const byDate = [...all].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const index = byDate.findIndex((story) => story.id === item.id);
  const newer = index > 0 ? byDate[index - 1] : undefined;
  const older = index >= 0 && index < byDate.length - 1 ? byDate[index + 1] : undefined;
  const others = byDate.filter((story) => story.id !== item.id);
  // Same topic first, then the latest of the rest.
  const related = [
    ...others.filter((story) => story.category === item.category),
    ...others.filter((story) => story.category !== item.category),
  ].slice(0, 3);
  const minutes = readingMinutes(item);
  const paragraphs = (item.body ?? "").split(/\n\s*\n/).filter((p) => p.trim());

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
          <Link to="/news" className="hover:text-t-primary">
            News
          </Link>
          <ChevronRight className="h-4 w-4" aria-hidden />
          <Link to="/news" search={{ category: item.category }} className="hover:text-t-primary">
            {item.category}
          </Link>
        </nav>

        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-t-cta px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              {CATEGORY_EMOJI[item.category]} {item.category}
            </span>
            <span className="inline-flex items-center gap-1 text-t-muted">
              <CalendarDays className="h-4 w-4" aria-hidden />
              <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
            </span>
            <span className="text-t-muted">·</span>
            <span className="inline-flex items-center gap-1 text-t-muted">
              <Clock3 className="h-4 w-4" aria-hidden />
              {minutes} min read
            </span>
          </div>
          {item.titleAm && (
            <p lang="am" className="mt-4 text-lg font-bold leading-snug text-t-ink sm:text-xl">
              {item.titleAm}
            </p>
          )}
          <h1 className="mt-2 font-display text-2xl font-bold leading-snug text-t-ink sm:text-3xl">
            {item.title}
          </h1>
          {(item.period || item.periodAm) && (
            <p className="mt-3 text-t-muted">
              {item.period}
              {item.period && item.periodAm && " · "}
              {item.periodAm && <span lang="am">{item.periodAm}</span>}
            </p>
          )}
        </header>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article aria-label="Story">
            <div className="mb-8 overflow-hidden rounded-3xl shadow-[var(--ank-elev)]">
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt=""
                  className="h-60 w-full object-cover sm:h-72 lg:h-80"
                />
              ) : (
                <div
                  className="grid h-48 place-items-center bg-gradient-to-br from-t-soft to-t-bg text-7xl sm:h-64"
                  aria-hidden
                >
                  {CATEGORY_EMOJI[item.category]}
                </div>
              )}
            </div>
            <div className="rounded-3xl border-l-4 border-t-cta bg-t-soft/60 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-wide text-t-primary">In short</p>
              <p className="mt-2 text-lg leading-8 text-t-ink">{item.summary}</p>
            </div>

            {paragraphs.length > 0 ? (
              <div className="mt-8 space-y-5 text-[17px] leading-8 text-t-ink/85">
                {paragraphs.map((paragraph, i) => (
                  <p key={i} className="whitespace-pre-wrap">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : (
              item.href &&
              item.href !== "/news" && (
                <p className="mt-8 text-t-muted">
                  The full story is published by {item.source || "the original source"}.{" "}
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-t-primary hover:underline"
                  >
                    Read it there
                  </a>
                  .
                </p>
              )
            )}

            {(newer || older) && (
              <nav
                aria-label="More stories"
                className="mt-12 grid gap-4 border-t border-t-border pt-8 sm:grid-cols-2"
              >
                {older ? <StepLink story={older} direction="older" /> : <span />}
                {newer && <StepLink story={newer} direction="newer" />}
              </nav>
            )}
          </article>

          <aside className="space-y-5 lg:sticky lg:top-20">
            <SideCard title="Story details">
              <dl className="space-y-3 text-sm">
                <Detail icon={<Tag className="h-4 w-4" />} label="Topic">
                  <Link
                    to="/news"
                    search={{ category: item.category }}
                    className="font-semibold text-t-primary hover:underline"
                  >
                    {item.category}
                  </Link>
                </Detail>
                <Detail icon={<CalendarDays className="h-4 w-4" />} label="Published">
                  {fullDate(item.publishedAt)}
                  <span className="block text-xs text-t-muted">
                    {formatPostedAgo(item.publishedAt)}
                  </span>
                </Detail>
                {(item.period || item.periodAm) && (
                  <Detail icon={<Clock3 className="h-4 w-4" />} label="Covers">
                    {item.period}
                    {item.periodAm && (
                      <span lang="am" className="block text-xs text-t-muted">
                        {item.periodAm}
                      </span>
                    )}
                  </Detail>
                )}
                {item.source && (
                  <Detail icon={<Newspaper className="h-4 w-4" />} label="Source">
                    {item.href && item.href !== "/news" ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-t-primary hover:underline"
                      >
                        {item.source} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    ) : (
                      item.source
                    )}
                  </Detail>
                )}
                <Detail icon={<Clock3 className="h-4 w-4" />} label="Reading time">
                  About {minutes} {minutes === 1 ? "minute" : "minutes"}
                </Detail>
              </dl>
            </SideCard>

            <SideCard title="Share this story">
              <ShareButtons title={item.title} postId={item.id} />
            </SideCard>

            <MarketCta />
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-16" aria-labelledby="related-news">
            <div className="flex items-end justify-between gap-3">
              <h2 id="related-news" className="font-display text-2xl font-bold text-t-ink">
                Keep reading
              </h2>
              <Link to="/news" className="text-sm font-semibold text-t-primary hover:underline">
                All news →
              </Link>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((story) => (
                <RelatedStory key={story.id} item={story} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-12 text-center">
          <Link
            to="/news"
            className="inline-flex items-center gap-2 rounded-full border border-t-border bg-t-surface px-5 py-2.5 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to all news
          </Link>
        </div>
      </main>
    </MarketplaceShell>
  );
}

function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)]">
      <h2 className="font-display text-lg font-bold text-t-ink">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Detail({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span
        className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-t-soft text-t-primary"
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-t-muted">{label}</dt>
        <dd className="mt-0.5 text-t-ink">{children}</dd>
      </div>
    </div>
  );
}

/** Only stories from the API are counted; bundled placeholder stories are not. */
const isLiveStory = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/**
 * Counts one view of a story per visit, with how long it was open, sent when
 * the reader leaves (another page, a closed tab or a hidden app).
 */
function useReadTracking(postId: string) {
  useEffect(() => {
    if (!isLiveStory(postId)) return undefined;
    const started = Date.now();
    let sent = false;
    const send = () => {
      if (sent) return;
      sent = true;
      recordNewsEvent(postId, "view", (Date.now() - started) / 1000);
    };
    window.addEventListener("pagehide", send);
    return () => {
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [postId]);
}

function ShareButtons({ title, postId }: { title: string; postId: string }) {
  const countShare = () => {
    if (isLiveStory(postId)) recordNewsEvent(postId, "share");
  };
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? "" : window.location.href;
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);
  const shares = [
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${link}&text=${text}`,
      color: "bg-[#229ED9]",
    },
    { label: "WhatsApp", href: `https://wa.me/?text=${text}%20${link}`, color: "bg-[#25D366]" },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
      color: "bg-[#1877F2]",
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${text}&url=${link}`,
      color: "bg-black",
    },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {shares.map((share) => (
          <a
            key={share.label}
            href={share.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={countShare}
            className={`${share.color} rounded-full px-3 py-2 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90`}
          >
            {share.label}
          </a>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          countShare();
          void navigator.clipboard?.writeText(window.location.href).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          });
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-t-border px-3 py-2 text-sm font-semibold text-t-ink hover:border-t-primary"
      >
        <Link2 className="h-4 w-4" aria-hidden />
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}

/** Points readers at the market: straight in when signed in, via sign-in otherwise. */
function MarketCta() {
  const signedIn = useSession().status === "signed-in";
  return (
    <section className="rounded-3xl bg-t-deep p-6 text-white">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
        <Store className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-xl font-bold">Ready to trade?</h2>
      <p className="mt-2 text-sm leading-6 text-white/75">
        Browse buy requests and sell offers for coffee, sesame, pulses and more.
      </p>
      <Link
        to={signedIn ? "/explore/offers" : "/login"}
        search={signedIn ? {} : { next: "/explore/offers" }}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-t-cta px-5 py-2.5 text-sm font-semibold text-white shadow"
      >
        {signedIn ? "Browse the market" : "Sign in to the market"}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}

function StepLink({ story, direction }: { story: NewsItem; direction: "older" | "newer" }) {
  return (
    <Link
      to="/news/$newsId"
      params={{ newsId: story.id }}
      className={`group rounded-3xl border border-t-border bg-t-surface p-5 transition-colors hover:border-t-primary ${direction === "newer" ? "sm:text-right" : ""}`}
    >
      <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-t-muted">
        {direction === "older" ? (
          <>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Previous story
          </>
        ) : (
          <>
            Next story <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </>
        )}
      </span>
      <p className="mt-2 line-clamp-2 font-display font-bold text-t-ink group-hover:text-t-primary">
        {story.title}
      </p>
    </Link>
  );
}

function RelatedStory({ item }: { item: NewsItem }) {
  return (
    <Link
      to="/news/$newsId"
      params={{ newsId: item.id }}
      className="group flex flex-col overflow-hidden rounded-3xl border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-t-soft to-t-bg">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-5xl opacity-70" aria-hidden>
            {CATEGORY_EMOJI[item.category]}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-t-primary">
          {item.category} · {formatNewsDate(item.publishedAt)}
        </p>
        <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-snug text-t-ink">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-t-muted">{item.summary}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-t-primary">
          Read story
        </span>
      </div>
    </Link>
  );
}
