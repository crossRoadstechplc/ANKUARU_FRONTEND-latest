import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BellRing,
  Check,
  Pencil,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";

import type {
  AlertStatus,
  ListingAlert,
  ListingAlertInput,
  SellerVerification,
} from "@/features/dashboard/api/alerts.api";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import {
  useDeleteListingAlert,
  useListingAlerts,
  useSaveListingAlert,
} from "@/features/dashboard/hooks/use-listing-alerts";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/features/dashboard/hooks/use-notifications";
import { fetchListings, type ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { fieldClass, FormField } from "@/features/marketplace/components/posting-form/form-field";
import {
  ALL_PRODUCTS,
  bilingual,
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  POST_INTENTS,
} from "@/features/marketplace/data/commodity-taxonomy";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";

const EMPTY_ALERT: ListingAlertInput = {
  name: "",
  enabled: true,
  intent: null,
  categories: [],
  products: [],
  keyword: null,
  regions: [],
  processes: [],
  transaction_types: [],
  grades: [],
  statuses: ["Active"],
  min_quantity: null,
  max_quantity: null,
  price_currency: null,
  min_price: null,
  max_price: null,
  seller_verification: "any",
};

const KNOWN_REGIONS = COFFEE_REGIONS.map((region) => region.name);
const SELLERS: { id: SellerVerification; label: string }[] = [
  { id: "any", label: "Any trader" },
  { id: "verified", label: "Verified only" },
  { id: "unverified", label: "Unverified only" },
];

const fieldLabel = "block text-xs font-semibold uppercase tracking-wide text-t-muted";

/** Saved listing searches: a notification arrives whenever a matching listing goes live. */
export function ListingAlertsPage() {
  const { alerts, isPending, error } = useListingAlerts();

  return (
    <>
      <PageHeader
        title="Listing alerts"
        extra={
          <Link to="/dashboard/alerts/new" className={wsButton.primary}>
            <Plus className="h-4 w-4" aria-hidden /> New alert
          </Link>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <DashPanel title="Your alerts">
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error.message}
            </p>
          ) : isPending ? (
            <p className="text-sm text-t-muted">Loading…</p>
          ) : alerts.length === 0 ? (
            <div className="py-8 text-center">
              <BellRing className="mx-auto h-8 w-8 text-t-muted" aria-hidden />
              <p className="mt-3 text-sm font-semibold">No alerts yet</p>
            </div>
          ) : (
            <ul className="divide-y divide-t-border">
              {alerts.map((alert) => (
                <AlertRow key={alert.id} alert={alert} />
              ))}
            </ul>
          )}
        </DashPanel>
        <RecentMatches />
      </div>
    </>
  );
}

function AlertRow({ alert }: { alert: ListingAlert }) {
  const save = useSaveListingAlert();
  const remove = useDeleteListingAlert();
  const { id, created_at: _created, updated_at: _updated, ...input } = alert;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-semibold", !alert.enabled && "text-t-muted")}>
          {alert.name}
          {!alert.enabled && <span className="ml-2 text-xs font-normal">(paused)</span>}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {describe(alert).map((part) => (
            <span
              key={part}
              className="rounded-full border border-t-border bg-t-bg px-2 py-0.5 text-xs text-t-muted"
            >
              {part}
            </span>
          ))}
        </div>
        {save.error || remove.error ? (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {(save.error ?? remove.error)?.message}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <label className="flex items-center gap-2 text-xs text-t-muted">
          <input
            type="checkbox"
            role="switch"
            checked={alert.enabled}
            disabled={save.isPending}
            onChange={(event) =>
              save.mutate({ id, input: { ...input, enabled: event.target.checked } })
            }
            className="h-4 w-4 accent-[var(--t-primary)]"
          />
          On
        </label>
        <Link to="/dashboard/alerts/$alertId" params={{ alertId: id }} className={wsButton.default}>
          <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
        </Link>
        <button
          type="button"
          className={wsButton.default}
          aria-label={`Delete ${alert.name}`}
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete the alert "${alert.name}"?`)) remove.mutate(id);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </li>
  );
}

/** Short labels for every filter the alert sets. */
function describe(alert: ListingAlertInput): string[] {
  const parts: string[] = [];
  if (alert.intent) parts.push(alert.intent === "sell" ? "Selling" : "Buying");
  const categories = alert.categories.map(
    (id) => CATEGORIES.find((category) => category.id === id)?.name ?? id,
  );
  parts.push(...categories, ...alert.products);
  if (alert.keyword) parts.push(`"${alert.keyword}"`);
  parts.push(...alert.regions, ...alert.processes, ...alert.transaction_types);
  if (alert.grades.length) parts.push(`Grade ${alert.grades.join(", ")}`);
  const range = (min: number | null, max: number | null, unit: string) =>
    min !== null && max !== null
      ? `${min}–${max} ${unit}`
      : min !== null
        ? `≥ ${min} ${unit}`
        : max !== null
          ? `≤ ${max} ${unit}`
          : null;
  const quantity = range(alert.min_quantity, alert.max_quantity, "qtl");
  if (quantity) parts.push(quantity);
  const price = range(alert.min_price, alert.max_price, alert.price_currency ?? "");
  if (price) parts.push(price);
  if (alert.seller_verification !== "any")
    parts.push(
      alert.seller_verification === "verified" ? "Verified sellers" : "Unverified sellers",
    );
  if (alert.statuses.includes("Closing Soon"))
    parts.push(alert.statuses.length === 2 ? "New + closing soon" : "Closing soon only");
  return parts.length ? parts : ["Every new listing"];
}

const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));
/** "Sesame Seed / ሰሊጥ" → "Sesame Seed"; alerts match on the English part. */
const english = (value: string) => value.split(" / ")[0]!.trim();
/** Mirrors `alert_slug` (migration 030): "East Wollega", "east-wollega" → "east-wollega". */
const slug = (value: string | null | undefined) =>
  english(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
/** A stored value for people: option IDs from the posting form become their names. */
const readable = (value: string) => {
  const known = COFFEE_REGIONS.find((region) => region.id === value);
  if (known) return known.name;
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
    ? value.replace(
        /(^|-)([a-z])/g,
        (_, dash: string, letter: string) => `${dash ? " " : ""}${letter.toUpperCase()}`,
      )
    : english(value);
};
const COFFEE_ONLY_FILTERS = { grades: [], processes: [], transaction_types: [] };
const COFFEE_REGION_NAMES = KNOWN_REGIONS.filter((name) => name !== "Any Region");
const categoryName = (id: string) => CATEGORIES.find((category) => category.id === id)?.name ?? id;

/** Quantities are stored in quintals; people may think in tonnes or kilograms. */
const UNITS = [
  { id: "quintal", label: "quintals", perQuintal: 1 },
  { id: "mt", label: "tonnes (MT)", perQuintal: 0.1 },
  { id: "kg", label: "kg", perQuintal: 100 },
] as const;
type UnitId = (typeof UNITS)[number]["id"];
const unitOf = (id: UnitId) => UNITS.find((unit) => unit.id === id)!;

type Tally = Map<string, number>;
type MarketOptions = {
  listings: ListingRecord[];
  categories: Tally;
  products: Map<string, Tally>;
  regions: Map<string, Tally>;
};

const add = (tallies: Map<string, Tally>, key: string, name: string) => {
  const tally = tallies.get(key) ?? new Map<string, number>();
  tally.set(name, (tally.get(name) ?? 0) + 1);
  tallies.set(key, tally);
};

/** What is listed right now, per category: drives the form's suggestions, counts and preview. */
function useMarketOptions(): MarketOptions {
  const { data } = useQuery({
    queryKey: [...queryKeys.listings.all, "alert-options"],
    queryFn: fetchListings,
    staleTime: 5 * 60_000,
  });
  return useMemo(() => {
    const options: MarketOptions = {
      listings: data ?? [],
      categories: new Map(),
      products: new Map(),
      regions: new Map(),
    };
    for (const listing of options.listings) {
      const category = listing.category;
      options.categories.set(category, (options.categories.get(category) ?? 0) + 1);
      const product = listing.product_name ?? readable(listing.product);
      if (product && product.toLowerCase() !== "general") add(options.products, category, product);
      const region = listing.region ? readable(listing.region) : "";
      if (region && region !== "Any Region") add(options.regions, category, region);
    }
    // Catalog products are offered even before anyone lists them.
    for (const product of ALL_PRODUCTS) {
      if (product.id === "general") continue;
      const tally = options.products.get(product.categoryId) ?? new Map<string, number>();
      if (!tally.has(product.name)) tally.set(product.name, 0);
      options.products.set(product.categoryId, tally);
    }
    return options;
  }, [data]);
}

/** Suggested names for the chosen categories (all categories when none is chosen), most listed first. */
function suggestionsFor(
  tallies: Map<string, Tally>,
  categories: string[],
  extra: string[] = [],
): { name: string; count: number }[] {
  const merged = new Map<string, number>(extra.map((name) => [name, 0]));
  for (const [category, tally] of tallies) {
    if (categories.length && !categories.includes(category)) continue;
    for (const [name, count] of tally) merged.set(name, (merged.get(name) ?? 0) + count);
  }
  return [...merged]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function regionExtras(categories: string[]) {
  return categories.includes("coffee") ? COFFEE_REGION_NAMES : [];
}

/** Mirrors `listing_quantity_quintals` in migration 029. */
function quantityInQuintals(quantity: string | null): number | null {
  const match = /^\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*([A-Za-z]+)?/.exec(quantity ?? "");
  if (!match) return null;
  const amount = Number(match[1]!.replaceAll(",", ""));
  const factor = /^\s*([0-9]+(?:\.[0-9]+)?)\s*$/.exec(quantity!.split(" / ")[2] ?? "");
  if (factor) return amount * Number(factor[1]);
  const unit = match[2]?.toLowerCase();
  if (!unit) return null;
  if (["quintal", "quintals", "qt", "qtl"].includes(unit)) return amount;
  if (["kg", "kgs", "kilogram", "kilograms"].includes(unit)) return amount / 100;
  if (["mt", "t", "ton", "tons", "tonne", "tonnes"].includes(unit)) return amount * 10;
  if (unit === "fcl") return amount * 200;
  return null;
}

/** Whether a live listing would trigger the alert; mirrors `notify_listing_alerts`. */
function listingMatches(listing: ListingRecord, alert: ListingAlertInput): boolean {
  const lower = (value: string | null | undefined) => (value ?? "").trim().toLowerCase();
  const either = (value: string | null, wanted: string[]) =>
    !wanted.length || (!!slug(value) && wanted.some((item) => slug(item) === slug(value)));
  if (!alert.statuses.includes(listing.status as AlertStatus)) return false;
  if (alert.intent && alert.intent !== listing.intent) return false;
  if (alert.categories.length && !alert.categories.includes(listing.category)) return false;
  if (
    alert.products.length &&
    !alert.products.some((item) =>
      [listing.product, listing.product_name].some(
        (value) => !!slug(value) && slug(value) === slug(item),
      ),
    )
  )
    return false;
  if (alert.keyword) {
    const haystack = [
      listing.product,
      readable(listing.product),
      listing.product_name,
      listing.description,
      listing.region,
      listing.region && readable(listing.region),
      listing.grade,
      listing.process,
      listing.process && readable(listing.process),
      listing.reference,
    ]
      .map(lower)
      .join(" ");
    if (!haystack.includes(lower(alert.keyword))) return false;
  }
  if (!either(listing.region, alert.regions)) return false;
  if (!either(listing.process, alert.processes)) return false;
  if (!either(listing.transaction_type, alert.transaction_types)) return false;
  if (alert.grades.length && !alert.grades.includes((listing.grade ?? "").trim().toUpperCase()))
    return false;
  if (alert.min_quantity !== null || alert.max_quantity !== null) {
    const quintals = quantityInQuintals(listing.quantity);
    if (quintals === null) return false;
    if (alert.min_quantity !== null && quintals < alert.min_quantity) return false;
    if (alert.max_quantity !== null && quintals > alert.max_quantity) return false;
  }
  if (alert.price_currency) {
    if (listing.price_amount === null || listing.price_currency !== alert.price_currency)
      return false;
    if (alert.min_price !== null && listing.price_amount < alert.min_price) return false;
    if (alert.max_price !== null && listing.price_amount > alert.max_price) return false;
  }
  if (alert.seller_verification !== "any")
    return (alert.seller_verification === "verified") === listing.owner_verified;
  return true;
}

/** A readable name from the choices, used when the trader leaves the name blank. */
function suggestedName(alert: ListingAlertInput): string {
  const what = alert.products.length
    ? alert.products.slice(0, 2).join(" & ")
    : alert.categories.length
      ? alert.categories.slice(0, 2).map(categoryName).join(" & ")
      : "All listings";
  const where = alert.regions.length ? ` · ${alert.regions.slice(0, 2).join(", ")}` : "";
  const side = alert.intent === "sell" ? " (offers)" : alert.intent === "buy" ? " (requests)" : "";
  return `${what}${where}${side}`.slice(0, 80);
}

/** Creates an alert, or edits the one named by `alertId`, on its own page. */
export function ListingAlertFormPage({ alertId }: { alertId?: string }) {
  const navigate = useNavigate();
  const { alerts, isPending, error } = useListingAlerts();
  const alert = alertId ? alerts.find((item) => item.id === alertId) : null;
  const back = { to: "/dashboard/alerts", label: "Listing alerts" };
  const done = () => void navigate({ to: "/dashboard/alerts" });

  if (alertId && !alert) {
    return (
      <>
        <PageHeader title="Edit alert" back={back} />
        <DashPanel title="Alert details" className="mx-auto w-full max-w-4xl">
          {isPending ? (
            <p className="text-sm text-t-muted">Loading…</p>
          ) : (
            <p role="alert" className="text-sm text-red-600">
              {error?.message ?? "This alert no longer exists."}
            </p>
          )}
        </DashPanel>
      </>
    );
  }
  return (
    <>
      <PageHeader title={alert ? alert.name : "New alert"} back={back} />
      <AlertForm key={alert?.id ?? "new"} alert={alert ?? null} onDone={done} />
    </>
  );
}

const ALERT_STEPS = ["Type", "Product", "Details", "Review"] as const;

/** Same look as the Create a listing form: big rounded fields and option buttons. */
const optionButton = (on: boolean) =>
  cn(
    "ank-btn inline-flex min-h-10 items-center rounded-xl border px-3 text-sm font-medium transition",
    on
      ? "border-t-primary bg-t-primary text-white shadow-sm"
      : "border-t-border bg-t-bg text-t-ink hover:border-t-primary",
  );
const stepButton = "ank-btn h-12 rounded-xl text-sm font-semibold";

const productLabel = (name: string) => {
  const product = ALL_PRODUCTS.find((item) => item.name === name);
  return product?.nameAm ? bilingual(product.name, product.nameAm) : name;
};

function AlertForm({ alert, onDone }: { alert: ListingAlert | null; onDone: () => void }) {
  const save = useSaveListingAlert();
  const market = useMarketOptions();
  const start = alert ?? EMPTY_ALERT;
  const [draft, setDraft] = useState<ListingAlertInput>(start);
  // Editing opens on the review, where every step is one tap away.
  const [step, setStep] = useState(alert ? ALERT_STEPS.length - 1 : 0);
  const [reached, setReached] = useState(alert ? ALERT_STEPS.length - 1 : 0);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<UnitId>("quintal");
  const [numbers, setNumbers] = useState({
    min_quantity: start.min_quantity?.toString() ?? "",
    max_quantity: start.max_quantity?.toString() ?? "",
    min_price: start.min_price?.toString() ?? "",
    max_price: start.max_price?.toString() ?? "",
  });

  const coffeeOnly = draft.categories.length === 1 && draft.categories[0] === "coffee";
  const productOptions = suggestionsFor(market.products, draft.categories);
  const regionOptions = suggestionsFor(
    market.regions,
    draft.categories,
    regionExtras(draft.categories),
  );
  const chosenLabel = draft.categories.length
    ? draft.categories.map(categoryName).join(", ")
    : null;

  const toQuintals = (value: string) => {
    const amount = numberOrNull(value);
    return amount === null ? null : Number((amount / unitOf(unit).perQuintal).toFixed(4));
  };
  const changeUnit = (next: UnitId) => {
    // Keep the same amount of goods when switching units.
    const convert = (value: string) => {
      const amount = numberOrNull(value);
      if (amount === null) return value;
      const quintals = amount / unitOf(unit).perQuintal;
      return String(Number((quintals * unitOf(next).perQuintal).toFixed(4)));
    };
    setNumbers((current) => ({
      ...current,
      min_quantity: convert(current.min_quantity),
      max_quantity: convert(current.max_quantity),
    }));
    setUnit(next);
  };

  /** Everything the trader has chosen, as it would be saved. */
  const pricing =
    numberOrNull(numbers.min_price) !== null || numberOrNull(numbers.max_price) !== null;
  const payload: ListingAlertInput = {
    ...draft,
    ...(coffeeOnly ? {} : COFFEE_ONLY_FILTERS),
    name: draft.name.trim() || suggestedName(draft),
    keyword: draft.keyword?.trim() || null,
    min_quantity: toQuintals(numbers.min_quantity),
    max_quantity: toQuintals(numbers.max_quantity),
    min_price: numberOrNull(numbers.min_price),
    max_price: numberOrNull(numbers.max_price),
    price_currency: pricing ? (draft.price_currency ?? "USD") : null,
  };
  const matching = market.listings.filter((listing) => listingMatches(listing, payload)).length;

  /** The first problem on a step, mirroring the API's rules. */
  const problemOn = (index: number): string => {
    if (index === 1 && payload.min_quantity !== null && payload.max_quantity !== null)
      if (payload.min_quantity > payload.max_quantity)
        return "The minimum quantity is above the maximum.";
    if (index === 2 && payload.min_price !== null && payload.max_price !== null)
      if (payload.min_price > payload.max_price) return "The minimum price is above the maximum.";
    return "";
  };

  const goTo = (index: number) => {
    setError("");
    setStep(index);
    setReached((current) => Math.max(current, index));
  };
  const next = () => {
    const problem = problemOn(step);
    setError(problem);
    if (!problem) goTo(Math.min(step + 1, ALERT_STEPS.length - 1));
  };
  const submit = () => {
    for (const index of [1, 2]) {
      const problem = problemOn(index);
      if (problem) {
        setStep(index);
        setError(problem);
        return;
      }
    }
    save.mutate(
      { ...(alert ? { id: alert.id } : {}), input: payload },
      {
        onSuccess: onDone,
        onError: (failure) => setError(failure.message || "Unable to save the alert."),
      },
    );
  };

  const set = <K extends keyof ListingAlertInput>(key: K, value: ListingAlertInput[K]) => {
    setError("");
    setDraft((current) => ({ ...current, [key]: value }));
  };
  type ListKey = "products" | "regions" | "processes" | "transaction_types" | "grades";
  const toggle = (key: ListKey) => (value: string) =>
    setDraft((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  const clear = (key: ListKey) => () => setDraft((current) => ({ ...current, [key]: [] }));
  const append = (key: "products" | "regions") => (value: string) =>
    setDraft((current) =>
      current[key].some((item) => item.toLowerCase() === value.toLowerCase())
        ? current
        : { ...current, [key]: [...current[key], value] },
    );

  /**
   * Changing categories reshapes the form: products and locations suggested only
   * by a category that is no longer chosen are dropped (typed-in ones stay), and
   * coffee-only filters are cleared unless Coffee is the only category.
   */
  const setCategories = (categories: string[]) =>
    setDraft((current) => {
      const names = (tallies: Map<string, Tally>, chosen: string[], extra: string[]) =>
        new Set(suggestionsFor(tallies, chosen, extra).map((option) => option.name));
      const prune = (selected: string[], tallies: Map<string, Tally>, region: boolean) => {
        const old = names(
          tallies,
          current.categories,
          region ? regionExtras(current.categories) : [],
        );
        const next = names(tallies, categories, region ? regionExtras(categories) : []);
        return selected.filter((item) => !old.has(item) || next.has(item));
      };
      const stillCoffeeOnly = categories.length === 1 && categories[0] === "coffee";
      return {
        ...current,
        categories,
        products: prune(current.products, market.products, false),
        regions: prune(current.regions, market.regions, true),
        ...(stillCoffeeOnly ? {} : COFFEE_ONLY_FILTERS),
      };
    });
  const toggleCategory = (id: string) =>
    setCategories(
      draft.categories.includes(id)
        ? draft.categories.filter((item) => item !== id)
        : [...draft.categories, id],
    );

  return (
    <DashPanel title="Alert details" className="mx-auto w-full max-w-4xl">
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <ol className="flex gap-2" aria-label="Progress">
          {ALERT_STEPS.map((label, index) => (
            <li key={label} className="flex-1">
              <button
                type="button"
                onClick={() => index <= reached && goTo(index)}
                className={cn(
                  "h-1.5 w-full rounded-full transition-colors",
                  index <= step ? "bg-t-primary" : "bg-t-border",
                )}
                aria-label={`Step ${index + 1}: ${label}`}
                aria-current={index === step ? "step" : undefined}
              />
            </li>
          ))}
        </ol>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-t-ink">
            Step {step + 1}: {ALERT_STEPS[step]}
          </p>
          {market.listings.length ? (
            <p className="text-xs font-medium text-t-muted" aria-live="polite">
              {matching} live {matching === 1 ? "listing matches" : "listings match"} now
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-t-border bg-t-surface p-4 sm:p-5">
          {step === 0 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                {INTENT_CARDS.map((card) => {
                  const active = (draft.intent ?? "any") === card.id;
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        set("intent", card.id === "any" ? null : card.id);
                        window.setTimeout(() => goTo(1), 220);
                      }}
                      className={cn(
                        "ank-btn flex min-h-[7.5rem] flex-col items-start gap-2 rounded-2xl px-4 py-4 text-left",
                        active
                          ? "bg-emerald-700 text-white shadow-sm hover:bg-emerald-800"
                          : "border border-t-border bg-t-bg text-t-ink hover:border-emerald-700",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-10 w-10 place-items-center rounded-xl",
                          active ? "bg-white/20" : "bg-t-surface text-emerald-700",
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="text-base font-bold tracking-tight">{card.title}</span>
                      <span
                        className={cn(
                          "text-xs font-medium leading-snug",
                          active ? "text-white/80" : "text-t-muted",
                        )}
                      >
                        {card.detail}
                        {card.nameAm ? (
                          <span className="mt-0.5 block opacity-90">{card.nameAm}</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <Field
                label="Category"
                onClear={draft.categories.length ? () => setCategories([]) : undefined}
              >
                <Options
                  options={CATEGORIES.map((category) => ({
                    id: category.id,
                    label: bilingual(category.name, category.nameAm),
                    count: market.categories.get(category.id) ?? 0,
                  }))}
                  selected={draft.categories}
                  onToggle={toggleCategory}
                  limit={Infinity}
                />
              </Field>

              <Field
                label="Product"
                onClear={draft.products.length ? clear("products") : undefined}
              >
                <Options
                  options={withSelected(productOptions, draft.products).map((option) => ({
                    ...option,
                    label: productLabel(option.label),
                  }))}
                  selected={draft.products}
                  onToggle={toggle("products")}
                />
                <AddValue
                  label="Add a product"
                  placeholder="Not listed? Type a product"
                  onAdd={append("products")}
                />
              </Field>

              <Field
                label={coffeeOnly ? "Region" : "Location"}
                onClear={draft.regions.length ? clear("regions") : undefined}
              >
                <Options
                  options={withSelected(regionOptions, draft.regions)}
                  selected={draft.regions}
                  onToggle={toggle("regions")}
                />
                <AddValue
                  label="Add a location"
                  placeholder="Not listed? Type a place"
                  onAdd={append("regions")}
                />
              </Field>

              {coffeeOnly ? (
                <>
                  <Field label="Grade" onClear={draft.grades.length ? clear("grades") : undefined}>
                    <Options
                      options={COFFEE_GRADES.map((grade) => ({ id: grade, label: grade }))}
                      selected={draft.grades}
                      onToggle={toggle("grades")}
                    />
                  </Field>
                  <Field
                    label="Process"
                    onClear={draft.processes.length ? clear("processes") : undefined}
                  >
                    <Options
                      options={COFFEE_PROCESSES.map((process) => ({
                        id: process.name,
                        label: bilingual(process.name, process.nameAm),
                      }))}
                      selected={draft.processes}
                      onToggle={toggle("processes")}
                    />
                  </Field>
                  <Field
                    label="Transaction"
                    onClear={
                      draft.transaction_types.length ? clear("transaction_types") : undefined
                    }
                  >
                    <Options
                      options={COFFEE_TRANSACTIONS.map((type) => ({
                        id: type.name,
                        label: bilingual(type.name, type.nameAm),
                      }))}
                      selected={draft.transaction_types}
                      onToggle={toggle("transaction_types")}
                    />
                  </Field>
                </>
              ) : null}

              <Field
                label="Quantity"
                hint={
                  unit !== "quintal" &&
                  (payload.min_quantity !== null || payload.max_quantity !== null)
                    ? `Saved as ${[payload.min_quantity, payload.max_quantity]
                        .map((value) => value ?? "any")
                        .join("–")} quintals.`
                    : undefined
                }
              >
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[1fr_auto_1fr_10rem]">
                  <NumberInput
                    label="Minimum quantity"
                    value={numbers.min_quantity}
                    onChange={(value) =>
                      setNumbers((current) => ({ ...current, min_quantity: value }))
                    }
                    placeholder="Min"
                  />
                  <span className="text-t-muted">–</span>
                  <NumberInput
                    label="Maximum quantity"
                    value={numbers.max_quantity}
                    onChange={(value) =>
                      setNumbers((current) => ({ ...current, max_quantity: value }))
                    }
                    placeholder="Max"
                  />
                  <select
                    aria-label="Quantity unit"
                    value={unit}
                    onChange={(event) => changeUnit(event.target.value as UnitId)}
                    className={cn(fieldClass, "col-span-3 sm:col-span-1")}
                  >
                    {UNITS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <Field label="Price range">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[7rem_1fr_auto_1fr]">
                  <select
                    aria-label="Price currency"
                    value={draft.price_currency ?? "USD"}
                    onChange={(event) => set("price_currency", event.target.value as "USD" | "ETB")}
                    className={cn(fieldClass, "col-span-3 sm:col-span-1")}
                  >
                    <option value="USD">USD</option>
                    <option value="ETB">ETB</option>
                  </select>
                  <NumberInput
                    label="Minimum price"
                    value={numbers.min_price}
                    onChange={(value) =>
                      setNumbers((current) => ({ ...current, min_price: value }))
                    }
                    placeholder="Min"
                  />
                  <span className="text-t-muted">–</span>
                  <NumberInput
                    label="Maximum price"
                    value={numbers.max_price}
                    onChange={(value) =>
                      setNumbers((current) => ({ ...current, max_price: value }))
                    }
                    placeholder="Max"
                  />
                </div>
              </Field>

              <Field label="Posted by">
                <Options
                  options={SELLERS}
                  selected={[draft.seller_verification]}
                  onToggle={(id) => set("seller_verification", id as SellerVerification)}
                />
              </Field>

              <FormField label="Keyword">
                <input
                  maxLength={100}
                  value={draft.keyword ?? ""}
                  onChange={(event) => set("keyword", event.target.value)}
                  placeholder="e.g. organic, export grade, Jimma station"
                  className={fieldClass}
                />
              </FormField>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <FormField label="Alert name">
                <input
                  maxLength={80}
                  value={draft.name}
                  onChange={(event) => set("name", event.target.value)}
                  placeholder={suggestedName(draft)}
                  className={fieldClass}
                />
              </FormField>

              <Field label="Notify me when a listing">
                <Options
                  options={[
                    { id: "Active", label: "Is posted" },
                    { id: "Closing Soon", label: "Is closing soon" },
                  ]}
                  selected={draft.statuses}
                  onToggle={(id) =>
                    setDraft((current) => {
                      const status = id as AlertStatus;
                      const next = current.statuses.includes(status)
                        ? current.statuses.filter((item) => item !== status)
                        : [...current.statuses, status];
                      return { ...current, statuses: next.length ? next : current.statuses };
                    })
                  }
                />
              </Field>

              <div className="rounded-xl border border-t-border bg-t-bg p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">Review</p>
                <AlertSummary alert={payload} onEdit={goTo} />
              </div>
            </div>
          )}

          {error && (
            <p
              className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => (step > 0 ? goTo(step - 1) : onDone())}
            className={cn(stepButton, "flex-1 border border-t-border")}
          >
            {step > 0 ? "Back" : "Cancel"}
          </button>
          {step < ALERT_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className={cn(stepButton, "flex-[1.4] bg-t-cta text-white")}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={save.isPending}
              className={cn(stepButton, "flex-[1.4] bg-t-cta text-white disabled:opacity-60")}
            >
              {save.isPending ? "Saving…" : alert ? "Save alert" : "Create alert"}
            </button>
          )}
        </div>
      </div>
    </DashPanel>
  );
}

const INTENT_CARDS: {
  id: "any" | "buy" | "sell";
  title: string;
  detail: string;
  nameAm?: string | undefined;
  icon: LucideIcon;
}[] = [
  {
    id: "sell",
    title: "Buy",
    detail: "Alert me to sellers' offers",
    nameAm: POST_INTENTS.find((intent) => intent.id === "buy")?.nameAm,
    icon: ShoppingBag,
  },
  {
    id: "buy",
    title: "Sell",
    detail: "Alert me to buyers' requests",
    nameAm: POST_INTENTS.find((intent) => intent.id === "sell")?.nameAm,
    icon: Store,
  },
  { id: "any", title: "Both", detail: "Offers and requests", icon: BellRing },
];

/** The review table, like the listing form's; each row jumps back to its step. */
function AlertSummary({
  alert,
  onEdit,
}: {
  alert: ListingAlertInput;
  onEdit: (step: number) => void;
}) {
  const any = (items: string[], label = "Any") => (items.length ? items.join(", ") : label);
  const range = (min: number | null, max: number | null, unit: string) =>
    min === null && max === null ? "Any" : `${min ?? "0"} – ${max ?? "no limit"} ${unit}`.trim();
  const rows: [string, string, number][] = [
    [
      "Looking for",
      alert.intent === "sell"
        ? "Sellers' offers"
        : alert.intent === "buy"
          ? "Buyers' requests"
          : "Offers and requests",
      0,
    ],
    ["Category", any(alert.categories.map(categoryName), "All categories"), 1],
    ["Product", any(alert.products), 1],
    ["Location", any(alert.regions), 1],
  ];
  if (alert.categories.length === 1 && alert.categories[0] === "coffee") {
    rows.push(
      ["Grade", any(alert.grades), 1],
      ["Process", any(alert.processes), 1],
      ["Transaction", any(alert.transaction_types), 1],
    );
  }
  rows.push(
    ["Quantity", range(alert.min_quantity, alert.max_quantity, "quintals"), 1],
    ["Price", range(alert.min_price, alert.max_price, alert.price_currency ?? ""), 2],
    ["Posted by", SELLERS.find((seller) => seller.id === alert.seller_verification)!.label, 2],
    ["Keyword", alert.keyword ?? "None", 2],
  );
  return (
    <dl className="mt-3 space-y-2 text-sm">
      {rows.map(([label, value, step]) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <dt className="shrink-0 text-t-muted">{label}</dt>
          <dd className="flex min-w-0 items-baseline gap-2 text-right font-medium">
            <span className="min-w-0 break-words">{value}</span>
            <button
              type="button"
              onClick={() => onEdit(step)}
              className="shrink-0 text-xs font-normal text-t-primary hover:underline"
              aria-label={`Change ${label.toLowerCase()}`}
            >
              Change
            </button>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Suggestions as options, keeping anything already chosen visible even if no longer suggested. */
function withSelected(options: { name: string; count: number }[], selected: string[]) {
  const names = new Set(options.map((option) => option.name));
  return [
    ...options.map((option) => ({ id: option.name, label: option.name, count: option.count })),
    ...selected.filter((name) => !names.has(name)).map((name) => ({ id: name, label: name })),
  ];
}

/** Adds a custom value on Enter or "Add" without leaving the step. */
function AddValue({
  label,
  placeholder,
  onAdd,
}: {
  label: string;
  placeholder: string;
  onAdd: (value: string) => void;
}) {
  const [value, setValue] = useState("");
  const commit = () => {
    const trimmed = value.trim();
    if (trimmed) onAdd(trimmed);
    setValue("");
  };
  return (
    <div className="mt-2 flex gap-2">
      <input
        value={value}
        maxLength={100}
        aria-label={label}
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
        className={cn(fieldClass, "min-w-0 flex-1")}
      />
      <button
        type="button"
        onClick={commit}
        disabled={!value.trim()}
        className="ank-btn inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border border-t-border px-4 text-sm font-semibold disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden /> Add
      </button>
    </div>
  );
}

/** A group of option buttons, labelled like the listing form's fields. */
function Field({
  label,
  hint,
  onClear,
  children,
}: {
  label: string;
  hint?: string | undefined;
  onClear?: (() => void) | undefined;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <div className="flex items-center justify-between gap-2">
        <legend className={fieldLabel}>{label}</legend>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-t-primary hover:underline"
          >
            Clear
          </button>
        ) : null}
      </div>
      <div className="mt-1.5 text-t-ink">{children}</div>
      {hint ? <p className="mt-1.5 text-xs text-t-muted">{hint}</p> : null}
    </fieldset>
  );
}

/** Multi-choice option buttons; long lists show the most listed first and fold the rest. */
function Options({
  options,
  selected,
  onToggle,
  limit = 12,
}: {
  options: { id: string; label: string; count?: number }[];
  selected: string[];
  onToggle: (id: string) => void;
  limit?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const folded = !expanded && options.length > limit;
  const shown = folded
    ? [
        ...options.slice(0, limit),
        ...options.slice(limit).filter((option) => selected.includes(option.id)),
      ]
    : options;
  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((option) => {
        const on = selected.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(option.id)}
            className={optionButton(on)}
          >
            {on ? <Check className="-ml-0.5 mr-1.5 h-4 w-4" aria-hidden /> : null}
            {option.label}
            {option.count !== undefined && option.count > 0 ? (
              <span
                className={cn(
                  "ml-2 rounded-md px-1.5 text-xs tabular-nums",
                  on ? "bg-white/20 text-white" : "bg-t-surface text-t-muted",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
      {options.length > limit ? (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          className="min-h-10 px-2 text-sm font-medium text-t-primary hover:underline"
        >
          {expanded ? "Show fewer" : `Show all ${options.length}`}
        </button>
      ) : null}
    </div>
  );
}

function NumberInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      type="number"
      min={0}
      step="any"
      inputMode="decimal"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className={cn(fieldClass, "min-w-0")}
    />
  );
}

function RecentMatches() {
  const { data, unread_count, isPending } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const matches = data.filter((item) => item.kind === "listing_alert");

  return (
    <DashPanel
      title="Recent matches"
      action={
        unread_count > 0 ? (
          <button type="button" className={wsButton.link} onClick={() => markAll.mutate()}>
            Mark all read
          </button>
        ) : undefined
      }
    >
      {isPending ? (
        <p className="text-sm text-t-muted">Loading…</p>
      ) : matches.length === 0 ? (
        <p className="py-6 text-center text-sm text-t-muted">No matches yet.</p>
      ) : (
        <ul className="divide-y divide-t-border">
          {matches.map((item) => (
            <li key={item.id} className="py-3 first:pt-0 last:pb-0">
              <MatchLink
                listingId={item.listing_id}
                onOpen={() => !item.read_at && markRead.mutate(item.id)}
              >
                <span className="flex items-start gap-2">
                  {!item.read_at && (
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-t-primary"
                      aria-label="Unread"
                    />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{item.title}</span>
                    {item.body ? (
                      <span className="block truncate text-xs text-t-muted">{item.body}</span>
                    ) : null}
                    <span className="block text-xs text-t-muted">
                      {formatDashDate(item.created_at)}
                    </span>
                  </span>
                </span>
              </MatchLink>
            </li>
          ))}
        </ul>
      )}
    </DashPanel>
  );
}

function MatchLink({
  listingId,
  onOpen,
  children,
}: {
  listingId: string | null;
  onOpen: () => void;
  children: ReactNode;
}) {
  if (!listingId) return <div>{children}</div>;
  return (
    <Link
      to="/explore/offers/$postId"
      params={{ postId: listingId }}
      onClick={onOpen}
      className="block rounded-md hover:bg-t-bg"
    >
      {children}
    </Link>
  );
}
