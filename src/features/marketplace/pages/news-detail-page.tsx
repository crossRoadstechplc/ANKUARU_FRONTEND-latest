import { SignInLink } from "@/features/auth/components/sign-in-link";
import { getRouteApi, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Facebook,
  Link2,
  MessageCircle,
  Send,
  Share2,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { recordNewsEvent } from "@/features/admin/api/content.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { NewsComments } from "@/features/marketplace/components/news-comments";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { formatNewsDate, newsCategoryLabel, type NewsItem } from "@/features/marketplace/data/news";
import { FALLBACK_IMAGE } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

const route = getRouteApi("/news_/$newsId");

const AMHARIC = /[ሀ-፿]/;

function readingMinutes(item: NewsItem) {
  const words = `${item.summary} ${item.body ?? ""}`.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

/** Text compared without spacing, zero-width characters or a trailing ellipsis. */
const flat = (text: string) =>
  text
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.…]+$/, "")
    .trim();

/** Whether the summary is only the opening of the body (as imported stories have it). */
function isExcerptOf(summary: string, body: string) {
  const lead = flat(summary);
  return lead.length > 0 && flat(body).startsWith(lead.slice(0, 200));
}

/** Ends like a sentence: a full stop (Latin or Ethiopic), question, exclamation or colon. */
const SENTENCE_END = /[.!?:;,"'”’)\]።፧፨፡፤፣]$/;

/**
 * The story body as headings and paragraphs. Blank lines and single line breaks both
 * start a new paragraph; a short line that does not end like a sentence, followed by
 * more text, reads as a subheading.
 */
function storyBlocks(body: string): { text: string; heading: boolean }[] {
  const lines = body
    .split(/\n+/)
    .map((line) => line.replace(/[\u200b-\u200d\ufeff]/g, "").trim())
    .filter(Boolean);
  return lines.map((text, i) => ({
    text,
    heading: i < lines.length - 1 && text.length <= 90 && !SENTENCE_END.test(text),
  }));
}

/** One story: headline, byline, picture, lead and body, with story details and sharing beside it. */
export function NewsDetailPage() {
  const { t, tp } = useLanguage();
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
  const publisher = item.source || "ANKUARU";

  // Amharic headline first, with the English one under it when both exist.
  const amharic = item.titleAm?.trim() || (AMHARIC.test(item.title) ? item.title : "");
  const english = item.title !== amharic ? item.title : "";
  const headline = amharic || item.title;
  const inAmharic = Boolean(amharic) && AMHARIC.test(`${item.summary} ${item.body ?? ""}`);
  const lang = inAmharic ? "am" : undefined;

  // Imported stories carry the opening of the body as their "summary" (cut at 800
  // characters, line breaks removed). Shown as a lead it repeats the story in bold, so
  // such a summary is skipped and the story is shown once, as written.
  const summaryIsExcerpt = isExcerptOf(item.summary, item.body ?? "");
  const blocks = storyBlocks(item.body ?? "").filter(
    (block, i) =>
      i > 0 ||
      (block.text !== item.title && block.text !== headline && block.text !== item.summary),
  );
  const original = item.href && item.href !== "/news" ? item.href : undefined;

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="page-container pb-20 pt-6 sm:pt-7">
        <nav aria-label={t("crumb.label")} className="text-sm text-t-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-t-primary">
                {t("nav.home")}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link to="/news" className="hover:text-t-primary">
                {t("nav.news")}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link
                to="/news"
                search={{ category: item.category }}
                aria-current="page"
                className="text-t-ink/80 hover:text-t-primary"
              >
                {newsCategoryLabel(item.category)}
              </Link>
            </li>
          </ol>
        </nav>

        <header className="mt-6 border-b border-t-border pb-5">
          <h1
            lang={amharic ? "am" : undefined}
            className="max-w-2xl font-display text-2xl font-bold leading-snug text-t-ink sm:text-3xl lg:text-[2.25rem] lg:leading-tight"
          >
            {headline}
          </h1>
          {amharic && english && (
            <p className="mt-2 max-w-2xl text-lg font-semibold text-t-ink/70 sm:text-xl">
              {english}
            </p>
          )}
          {(item.period || item.periodAm) && (
            <p className="mt-2 text-t-muted">
              {item.period}
              {item.period && item.periodAm && " · "}
              {item.periodAm && <span lang="am">{item.periodAm}</span>}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-t-ink">
              <span className="inline-flex items-center gap-3">
                <span
                  className="grid size-9 place-items-center rounded-full bg-t-primary/10 font-display font-bold text-t-primary"
                  aria-hidden
                >
                  {publisher.charAt(0).toUpperCase()}
                </span>
                <span className="font-medium">{publisher}</span>
              </span>
              <span className="hidden h-5 w-px bg-t-border sm:block" aria-hidden />
              <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
              <span className="hidden h-5 w-px bg-t-border sm:block" aria-hidden />
              <span>{t("news.minRead", { count: minutes })}</span>
            </div>
            <div className="flex items-center gap-1 text-sm">
              <SaveButton postId={item.id} />
              <span className="h-5 w-px bg-t-border" aria-hidden />
              <QuickShare title={headline} summary={item.summary} postId={item.id} />
            </div>
          </div>
        </header>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
          <article aria-label={t("news.story")} className="min-w-0 lg:col-start-1 lg:row-start-1">
            <StoryImage item={item} />

            {/* A real summary leads the story; an excerpt of the body would only repeat it. */}
            {!summaryIsExcerpt && (
              <p
                lang={lang}
                className="mt-6 max-w-prose text-[17px] font-medium leading-8 text-t-ink"
              >
                {item.summary}
              </p>
            )}

            {blocks.length > 0 ? (
              <section className={cn("mt-6", !summaryIsExcerpt && "border-t border-t-border pt-6")}>
                {!summaryIsExcerpt && (
                  <h2 lang={lang} className="font-display text-lg font-semibold text-t-ink">
                    {inAmharic ? "ተጨማሪ ዝርዝሮች" : t("news.fullStory")}
                  </h2>
                )}
                <div
                  lang={lang}
                  className={cn(
                    "max-w-prose space-y-5 text-[15px] leading-7 text-t-ink/85 sm:text-base",
                    !summaryIsExcerpt && "mt-3",
                  )}
                >
                  {blocks.map((block, i) =>
                    block.heading ? (
                      <h3
                        key={i}
                        className="pt-2 font-display text-lg font-semibold leading-snug text-t-ink sm:text-xl"
                      >
                        {block.text}
                      </h3>
                    ) : (
                      <p key={i} className="break-words">
                        {block.text}
                      </p>
                    ),
                  )}
                </div>
              </section>
            ) : (
              original && (
                <p className="mt-6 max-w-prose border-t border-t-border pt-6 text-[15px] leading-7 text-t-muted">
                  {t("news.publishedBy", { publisher })}{" "}
                  <a
                    href={original}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-t-primary hover:underline"
                  >
                    {t("news.readThere")}
                  </a>
                  .
                </p>
              )
            )}

            {(newer || older) && (
              <nav
                aria-label={t("news.moreStories")}
                className="mt-12 grid gap-4 border-t border-t-border pt-8 sm:grid-cols-2"
              >
                {older ? <StepLink story={older} direction="older" /> : <span />}
                {newer && <StepLink story={newer} direction="newer" />}
              </nav>
            )}

            {/* Placeholder stories bundled with the app have nowhere to keep comments. */}
            {isLiveStory(item.id) && <NewsComments postId={item.id} />}
          </article>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
            <section className="rounded-2xl border border-t-border bg-t-surface p-6 shadow-sm">
              <h2 className="font-display text-lg font-bold text-t-ink">{t("news.aboutStory")}</h2>
              <dl className="mt-3 divide-y divide-t-border text-sm">
                <Row label={t("news.topic")}>
                  <Link
                    to="/news"
                    search={{ category: item.category }}
                    className="font-medium text-t-primary hover:underline"
                  >
                    {newsCategoryLabel(item.category)}
                  </Link>
                </Row>
                <Row label={t("news.publisher")}>
                  {original ? (
                    <a
                      href={original}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-t-primary hover:underline"
                    >
                      {publisher}
                    </a>
                  ) : (
                    publisher
                  )}
                </Row>
                <Row label={t("news.published")}>{formatNewsDate(item.publishedAt)}</Row>
                {(item.period || item.periodAm) && (
                  <Row label={t("news.covers")}>{item.period || item.periodAm}</Row>
                )}
                <Row label={t("news.readingTime")}>
                  {tp("news.minutes", minutes)}
                </Row>
              </dl>

              <div className="mt-5 border-t border-t-border pt-5">
                <h2 className="font-display text-lg font-bold text-t-ink">{t("news.shareStory")}</h2>
                <ShareButtons title={headline} postId={item.id} />
              </div>
            </section>

            <MarketCta />
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-16" aria-labelledby="related-news">
            <div className="flex items-end justify-between gap-3">
              <h2 id="related-news" className="font-display text-2xl font-bold text-t-ink">
                {t("news.keepReading")}
              </h2>
              <Link to="/news" className="text-sm font-semibold text-t-primary hover:underline">
                {t("news.all")}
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
            {t("news.backToAll")}
          </Link>
        </div>
      </main>
    </MarketplaceShell>
  );
}

/** The story's photo, or a labelled illustration when it has none (or it fails to load). */
function StoryImage({ item }: { item: NewsItem }) {
  const { t } = useLanguage();
  const [ownFailed, setOwnFailed] = useState(false);
  const illustrative = !item.imageUrl || ownFailed;
  return (
    <figure>
      <div className="aspect-[16/9] max-h-[22rem] w-full overflow-hidden rounded-2xl bg-t-soft/60 sm:aspect-[5/2]">
        <img
          key={illustrative ? "fallback" : item.imageUrl}
          src={illustrative ? FALLBACK_IMAGE.news : item.imageUrl}
          alt=""
          onError={() => setOwnFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
      {illustrative && (
        <figcaption className="mt-2 text-xs text-t-muted">
          {t("news.illustrative", { category: newsCategoryLabel(item.category) })}
        </figcaption>
      )}
    </figure>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 py-2.5">
      <dt className="text-t-muted">{label}</dt>
      <dd className="break-words text-t-ink">{children}</dd>
    </div>
  );
}

const SAVED_KEY = "saved-news";

function readSaved(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Bookmarks the story in this browser. */
function SaveButton({ postId }: { postId: string }) {
  const { t } = useLanguage();
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(readSaved().includes(postId)), [postId]);
  const toggle = () => {
    const current = readSaved();
    const next = current.includes(postId)
      ? current.filter((id) => id !== postId)
      : [postId, ...current].slice(0, 200);
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable (private mode); the toggle still reflects this visit.
    }
    setSaved(next.includes(postId));
  };
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={toggle}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-lg px-3 font-medium transition-colors hover:bg-t-soft/60",
        saved ? "text-t-primary" : "text-t-ink",
      )}
    >
      <Icon className={cn("h-5 w-5", saved && "fill-current")} aria-hidden />
      {t(saved ? "card.saved" : "card.save")}
    </button>
  );
}

/** Opens the device share sheet, or copies the link where there is none. */
function QuickShare({
  title,
  summary,
  postId,
}: {
  title: string;
  summary: string;
  postId: string;
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: summary, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }
      if (isLiveStory(postId)) recordNewsEvent(postId, "share");
    } catch {
      // Share sheet dismissed or clipboard blocked.
    }
  };
  return (
    <button
      type="button"
      onClick={() => void share()}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 font-medium text-t-ink transition-colors hover:bg-t-soft/60"
    >
      {copied ? (
        <Check className="h-5 w-5" aria-hidden />
      ) : (
        <Share2 className="h-5 w-5" aria-hidden />
      )}
      <span aria-live="polite">{t(copied ? "news.linkCopied" : "common.share")}</span>
    </button>
  );
}

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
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
  const { t } = useLanguage();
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
      icon: <Send className="h-5 w-5" aria-hidden />,
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${text}%20${link}`,
      icon: <MessageCircle className="h-5 w-5" aria-hidden />,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
      icon: <Facebook className="h-5 w-5" aria-hidden />,
    },
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${text}&url=${link}`,
      icon: <XLogo className="h-4 w-4" />,
    },
  ];
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-3">
        {shares.map((share) => (
          <a
            key={share.label}
            href={share.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={countShare}
            aria-label={t("news.shareOn", { network: share.label })}
            title={share.label}
            className="grid h-11 w-14 place-items-center rounded-lg border border-t-border text-t-ink transition-colors hover:border-t-primary hover:text-t-primary"
          >
            {share.icon}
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
        className="mt-4 inline-flex items-center gap-2 text-sm text-t-muted transition-colors hover:text-t-primary"
      >
        {copied ? (
          <Check className="h-4 w-4" aria-hidden />
        ) : (
          <Link2 className="h-4 w-4" aria-hidden />
        )}
        <span aria-live="polite">{t(copied ? "news.linkCopied" : "news.copyLink")}</span>
      </button>
    </div>
  );
}

/** Points readers at the market: straight in when signed in, via sign-in otherwise. */
function MarketCta() {
  const { t } = useLanguage();
  const signedIn = useSession().status === "signed-in";
  return (
    <section className="rounded-2xl bg-t-soft/60 p-6">
      <h2 className="font-display text-lg font-bold text-t-ink">{t("news.exploreMarket")}</h2>
      <p className="mt-2 text-sm leading-6 text-t-muted">
        {t("news.exploreText")}
      </p>
      {signedIn ? (
        <Link
          to="/explore/offers"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-t-primary hover:underline"
        >
          {t("news.browseMarket")}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <SignInLink
          next="/explore/offers"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-t-primary hover:underline"
        >
          {t("news.signInMarket")}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </SignInLink>
      )}
    </section>
  );
}

function StepLink({ story, direction }: { story: NewsItem; direction: "older" | "newer" }) {
  const { t } = useLanguage();
  return (
    <Link
      to="/news/$newsId"
      params={{ newsId: story.id }}
      className={`group rounded-3xl border border-t-border bg-t-surface p-5 transition-colors hover:border-t-primary ${direction === "newer" ? "sm:text-right" : ""}`}
    >
      <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-t-muted">
        {direction === "older" ? (
          <>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {t("news.previousStory")}
          </>
        ) : (
          <>
            {t("news.nextStory")} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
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
  const { t } = useLanguage();
  return (
    <Link
      to="/news/$newsId"
      params={{ newsId: item.id }}
      className="group flex flex-col overflow-hidden rounded-3xl border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-t-soft">
        <FallbackImage
          src={item.imageUrl}
          fallback={FALLBACK_IMAGE.news}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-t-primary">
          {newsCategoryLabel(item.category)} · {formatNewsDate(item.publishedAt)}
        </p>
        <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-snug text-t-ink">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-t-muted">{item.summary}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-t-primary">
          {t("news.readStory")}
        </span>
      </div>
    </Link>
  );
}
