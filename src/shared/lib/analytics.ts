/**
 * Google Analytics 4, through Google's gtag.js and nothing else (no Tag Manager
 * container, no npm package). Browser only; every function is a safe no-op on the
 * server, in tests and whenever analytics is off, and none of them ever throws.
 *
 * Collection needs all of:
 * - `VITE_GA_MEASUREMENT_ID` set for the build (unset: analytics is off);
 * - the page's hostname in `VITE_GA_HOSTNAMES` (hostnames or URLs, comma-separated),
 *   so localhost, staging and Vercel preview URLs never report into the production
 *   property. Built sites need the list; only `npm run dev` may leave it empty;
 * - consent to analytics: the visitor's saved choice (`setAnalyticsConsent`), or
 *   `VITE_GA_CONSENT_DEFAULT=granted` when there is none. Without consent gtag.js
 *   is not even loaded;
 * - a page that is not staff, admin or design-showcase work, and a visitor who is
 *   not signed in with a staff account.
 *
 * What is sent is decided here, not by Google's defaults: page views only when the
 * path changes (not for filters, sorting or paging), page URLs stripped of every
 * query parameter except marketing attribution, and typed events whose values are
 * short identifiers, never free text.
 */

// ---------------------------------------------------------------------------
// Events: the only names and parameters the app can send.
// ---------------------------------------------------------------------------

/** What made the sign-in modal open. */
export type SignInReason =
  | "sign_in_link"
  | "gated_page"
  | "contact"
  | "post_listing"
  | "forex_history"
  | "news_comment"
  | "forex_banks";

type Intent = "buy" | "sell";

/** GA4's item shape, reduced to catalog identifiers. */
export type AnalyticsItem = {
  item_id: string;
  item_name?: string;
  item_category?: string;
  item_category2?: string;
  item_variant?: string;
};

export type AnalyticsEvents = {
  sign_in_prompt: { reason: SignInReason };
  login: {
    method: "pin" | "sms_code";
    /** A PIN was created in this sign-in: first ever ("first") or after "Forgot PIN" ("reset"). */
    pin_setup: "none" | "first" | "reset";
  };
  sign_in_error: { step: "phone" | "pin" | "code" | "set_pin"; error_code: string };
  view_item: { listing_intent: Intent; item_category: string; items: AnalyticsItem[] };
  contact_click: {
    listing_intent: Intent;
    item_category: string;
    outcome: "form" | "needs_verification" | "needs_sign_in";
  };
  generate_lead: { listing_intent: Intent; item_category: string };
  post_listing_start: { entry: "modal" | "page"; signed_in: boolean };
  post_listing_step: { step_number: number; step_name: string };
  /** Live or sent for review: never a draft. */
  listing_submitted: {
    listing_intent: Intent;
    item_category: string;
    product_count: number;
    listing_status: "active" | "pending_review";
    submission_source: "posting_form" | "my_listings";
  };
  listing_draft_saved: {
    listing_intent: Intent;
    item_category: string;
    product_count: number;
    guest_started: boolean;
  };
  kyc_submitted: { verification_type: "individual" | "business" };
  filter_listings: {
    listing_intent: string;
    item_category: string;
    product: string;
    region: string;
    verified_only: boolean;
  };
  add_to_wishlist: { item_category: string; items: AnalyticsItem[] };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

/** Who is signed in, as plain facts (this module does not read the session itself). */
export type AnalyticsUser = {
  staff: boolean;
  trader_role?: string | undefined;
  verification_tier?: string | undefined;
} | null;

export type ConsentChoice = "granted" | "denied";

// ---------------------------------------------------------------------------
// Configuration (read on use, so tests and environments can change it).
// ---------------------------------------------------------------------------

const CONSENT_KEY = "ankuaru-analytics-consent";
const GTAG_SRC = "https://www.googletagmanager.com/gtag/js";

/** Paths that are never measured: staff tools and design explorations. */
const EXCLUDED_PATHS = ["/admin", "/themes", "/trade"];

/** Query parameters kept in page URLs: marketing attribution, then safe marketplace context. */
const ATTRIBUTION_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
];
const CONTEXT_PARAMS = ["intent", "category"];

function env(name: string): string {
  const value: unknown = import.meta.env[name];
  return typeof value === "string" ? value.trim() : "";
}

/** "https://Site.example.com/", "site.example.com:443" → "site.example.com". */
export function hostnameOf(entry: string): string {
  const text = entry.trim().toLowerCase();
  if (!text) return "";
  try {
    return new URL(text.includes("://") ? text : `https://${text}`).hostname;
  } catch {
    return "";
  }
}

function config() {
  const debugSetting = env("VITE_GA_DEBUG");
  return {
    measurementId: env("VITE_GA_MEASUREMENT_ID"),
    hostnames: env("VITE_GA_HOSTNAMES").split(",").map(hostnameOf).filter(Boolean),
    consentDefault: (env("VITE_GA_CONSENT_DEFAULT") === "granted"
      ? "granted"
      : "denied") as ConsentChoice,
    // On in development unless turned off; in builds only when asked for.
    debug: debugSetting === "true" || (import.meta.env.DEV && debugSetting !== "false"),
  };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

let loaded = false;
let user: AnalyticsUser = null;
/** The last path a page view was considered for: the same path is never counted twice in a row. */
let lastPath: string | null = null;
/** That page's title, kept so a page opened before consent can still be counted with it. */
let lastTitle = "";
let page: { location: string; referrer: string; title: string; group: string } | null = null;
/** Keys of once-per-page events already sent on the page at `oncePath`. */
let sentThisPage = new Set<string>();
let oncePath: string | null = null;

/** Runs `work`, swallowing any failure: analytics must never break the app. */
function safely(work: () => void) {
  try {
    work();
  } catch (error) {
    if (config().debug) console.warn("[analytics]", error);
  }
}

// ---------------------------------------------------------------------------
// Sanitising: what may leave the browser.
// ---------------------------------------------------------------------------

/** Lower-case catalog keys and enums only; anything else (free text, ids) becomes "other". */
export function token(value: string | null | undefined, fallback = "unknown"): string {
  const text = (value ?? "").trim().toLowerCase();
  if (!text) return fallback;
  return /^[a-z0-9][a-z0-9_-]{0,39}$/.test(text) ? text : "other";
}

function normalisePath(pathname: string) {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

export function isExcludedPath(pathname: string) {
  const path = normalisePath(pathname);
  return EXCLUDED_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

/**
 * An app URL as it may be reported: origin and path, plus only the attribution
 * parameters (and marketplace side/category when they are plain keys). Everything
 * else, such as `?q=`, `?next=` and the hash, is dropped.
 */
export function sanitizePageUrl(href: string): string {
  const url = new URL(href);
  const kept = new URLSearchParams();
  for (const name of ATTRIBUTION_PARAMS) {
    const value = url.searchParams.get(name);
    if (value) kept.set(name, value.slice(0, 100));
  }
  for (const name of CONTEXT_PARAMS) {
    const value = url.searchParams.get(name);
    if (value && token(value, "") === value) kept.set(name, value);
  }
  const query = kept.toString();
  return `${url.origin}${normalisePath(url.pathname)}${query ? `?${query}` : ""}`;
}

/** The referring page without its query or hash; this site's own pages are sanitised like page URLs. */
export function sanitizeReferrer(referrer: string, ownOrigin: string): string {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    if (url.origin === ownOrigin) return sanitizePageUrl(referrer);
    return `${url.origin}${url.pathname === "/" ? "" : url.pathname}`;
  } catch {
    return "";
  }
}

/** A coarse page type, for GA's "content group" reports. */
export function contentGroup(pathname: string): string {
  const path = normalisePath(pathname);
  if (path === "/") return "home";
  if (/^\/explore\/offers\/[^/]+$/.test(path)) return "listing_detail";
  if (path.startsWith("/explore")) return "marketplace";
  const sections: [string, string][] = [
    ["/news", "news"],
    ["/tenders", "tenders"],
    ["/events", "events"],
    ["/forex", "forex"],
    ["/resources", "resources"],
    ["/about", "about"],
    ["/contact", "contact"],
    ["/login", "sign_in"],
    ["/dashboard", "dashboard"],
  ];
  const match = sections.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  return match?.[1] ?? "other";
}

/**
 * The title as it may be reported. A listing's title is its product name as stored,
 * which traders (and Telegram imports) can write freely, so listing pages report a
 * fixed title; `view_item` carries the catalog product key instead.
 */
function reportedTitle(pathname: string, title: string) {
  return contentGroup(pathname) === "listing_detail" ? "Listing" : title;
}

// ---------------------------------------------------------------------------
// Consent
// ---------------------------------------------------------------------------

function storedConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function analyticsConsent(): ConsentChoice {
  return storedConsent() ?? config().consentDefault;
}

/** Whether the visitor has chosen yet (the consent banner asks until they have). */
export function hasAnalyticsChoice(): boolean {
  return storedConsent() !== null;
}

/**
 * Records the visitor's choice (for a consent banner or settings switch). Granting
 * starts measuring from the current page; denying stops all collection at once,
 * including gtag.js's own hits if it was already loaded, and removes its cookies.
 */
export function setAnalyticsConsent(choice: ConsentChoice) {
  safely(() => {
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Not stored: the choice still applies to this page.
    }
    // Google's documented switch: while true, gtag.js sends nothing for this ID.
    const { measurementId } = config();
    if (measurementId) {
      (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] =
        choice === "denied";
    }
    if (choice === "denied") {
      if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
      clearAnalyticsCookies();
      return;
    }
    if (loaded) gtag("consent", "update", { analytics_storage: "granted" });
    // Count the page the visitor is on now.
    const current = lastPath;
    lastPath = null;
    if (current) trackPageView(current, lastTitle);
  });
}

/** Removes GA's first-party cookies (`_ga`, `_ga_<stream>`) from this host and its parent domains. */
function clearAnalyticsCookies() {
  const names = document.cookie
    .split(";")
    .map((cookie) => cookie.split("=")[0]?.trim() ?? "")
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  const labels = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < labels.length - 1; i += 1)
    domains.push(`; domain=.${labels.slice(i).join(".")}`);
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

// ---------------------------------------------------------------------------
// Loading gtag.js
// ---------------------------------------------------------------------------

function gtag(...args: unknown[]) {
  (window as AnalyticsWindow).gtag?.(...args);
}

/** Whether analytics is set up for this site and address (so consent is worth asking for). */
export function analyticsAvailable(): boolean {
  if (typeof window === "undefined") return false;
  const { measurementId, hostnames } = config();
  if (!measurementId) return false;
  // A built site reports only from the hostnames it names: without a list it reports
  // nowhere, so localhost previews of a build and Vercel preview URLs never count.
  // The dev server (`npm run dev`) may leave the list empty to test from any address.
  return hostnames.length === 0
    ? import.meta.env.DEV
    : hostnames.includes(window.location.hostname);
}

/** Whether anything may be sent from `pathname` right now. */
function allowed(pathname: string) {
  if (!analyticsAvailable()) return false;
  if (user?.staff) return false;
  if (isExcludedPath(pathname)) return false;
  return analyticsConsent() === "granted";
}

/** Adds gtag.js once, with advertising features off and no automatic page views. */
function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  const { measurementId, debug } = config();
  const w = window as AnalyticsWindow;
  w.dataLayer = w.dataLayer ?? [];
  // gtag.js reads its commands as `arguments` objects; an array would be ignored.
  w.gtag = function gtagShim() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer?.push(arguments);
  };
  // Loaded only after analytics consent; advertising storage and signals stay denied.
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("js", new Date());
  gtag("config", measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    // Any value of debug_mode, even false, turns debugging on: only add it when wanted.
    ...(debug ? { debug_mode: true } : {}),
  });
  gtag("set", "user_properties", userProperties(user));
  const script = document.createElement("script");
  script.async = true;
  script.src = `${GTAG_SRC}?id=${encodeURIComponent(measurementId)}`;
  // Blocked or offline: the app carries on; queued commands are simply never sent.
  script.onerror = () => {};
  document.head.appendChild(script);
}

/** Guests clear the trader properties (null removes a user property in GA4). */
function userProperties(current: AnalyticsUser) {
  return current && !current.staff
    ? {
        user_type: "trader",
        trader_role: token(current.trader_role),
        verification_tier: token(current.verification_tier),
      }
    : { user_type: "guest", trader_role: null, verification_tier: null };
}

function send(name: string, params: Record<string, unknown>) {
  ensureLoaded();
  const current = currentPage();
  const payload = {
    ...params,
    page_location: current.location,
    page_referrer: current.referrer,
    page_title: current.title,
    content_group: current.group,
  };
  gtag("event", name, payload);
  if (config().debug) console.info("[analytics]", name, payload);
}

/**
 * The page an event happened on. A new page's own effects (such as `view_item`) run
 * before the router reports the navigation, so the address bar, which has already
 * changed, decides; the recorded page view adds its title once it matches.
 */
function currentPage() {
  const location = sanitizePageUrl(window.location.href);
  if (page && page.location === location) return page;
  return {
    location,
    referrer: page?.location ?? sanitizeReferrer(document.referrer, window.location.origin),
    title: reportedTitle(window.location.pathname, document.title),
    group: contentGroup(window.location.pathname),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Reports a page view for `pathname`, unless the last one was for the same path:
 * changes to the query (filters, sorting, paging), reloads of the same page after
 * signing in, and repeated router events are not new pages.
 */
export function trackPageView(pathname: string, title: string) {
  safely(() => {
    if (typeof window === "undefined") return;
    const path = normalisePath(pathname);
    if (path === lastPath) return;
    lastPath = path;
    lastTitle = title;
    if (!allowed(path)) return;

    const location = sanitizePageUrl(window.location.href);
    const referrer = page
      ? page.location
      : sanitizeReferrer(document.referrer, window.location.origin);
    page = { location, referrer, title: reportedTitle(path, title), group: contentGroup(path) };
    ensureLoaded();
    // Later automatic hits (engagement, session start) use the sanitised page too.
    gtag("set", {
      page_location: page.location,
      page_referrer: page.referrer,
      page_title: page.title,
    });
    send("page_view", {});
  });
}

/** Sends one business event, if analytics may run on the current page. */
export function track<K extends AnalyticsEventName>(name: K, params: AnalyticsEvents[K]) {
  safely(() => {
    if (typeof window === "undefined" || !allowed(window.location.pathname)) return;
    send(name, params);
  });
}

/** Like `track`, but at most once per page view for the same `key` (StrictMode, re-renders). */
export function trackOncePerPage<K extends AnalyticsEventName>(
  key: string,
  name: K,
  params: AnalyticsEvents[K],
) {
  safely(() => {
    if (typeof window === "undefined") return;
    const path = normalisePath(window.location.pathname);
    if (path !== oncePath) {
      oncePath = path;
      sentThisPage = new Set();
    }
    const id = `${name}:${key}`;
    if (sentThisPage.has(id)) return;
    sentThisPage.add(id);
    track(name, params);
  });
}

/** Keeps the signed-in account's role in step: staff are never measured; traders carry user properties. */
export function identifyAnalyticsUser(next: AnalyticsUser) {
  safely(() => {
    user = next;
    if (loaded) gtag("set", "user_properties", userProperties(next));
  });
}

/** Test-only: forget everything, as on a fresh page load. */
export function resetAnalyticsForTests() {
  loaded = false;
  user = null;
  lastPath = null;
  lastTitle = "";
  page = null;
  sentThisPage = new Set();
  oncePath = null;
}
