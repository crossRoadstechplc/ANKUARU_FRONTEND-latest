import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight, MapPin } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { fetchPriceBoard, type BoardItem, type PriceGroup } from "@/features/prices/api/prices.api";
import { CurrencySwitch } from "@/features/prices/components/currency-switch";
import { GroupIcon } from "@/features/prices/components/group-icon";
import {
  formatDay,
  groupKey,
  localName,
  percentChange,
  unitKey,
  useCurrency,
} from "@/features/prices/lib/price-display";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/shared/components/ui/carousel";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** What most visitors look for first: the "Popular" tab, in this order. */
const POPULAR = [
  "fuel-benzine",
  "fuel-diesel",
  "food-teff-white",
  "food-cooking-oil",
  "household-lpg",
  "transport-minibus",
  "goods-gold",
  "food-sugar",
  "food-onions",
  "drink-coffee-roasted",
];
const TABS = ["popular", "fuel", "food", "goods"] as const;
type Tab = (typeof TABS)[number];
const MAX_CARDS = 12;

/** Each group's badge colours, so a fuel card and a food card read apart at a glance. */
const GROUP_TINT: Record<PriceGroup, string> = {
  fuel: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  food: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300",
  drinks: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
  household: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  personal_care: "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-300",
  health: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  clothing: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  goods: "bg-yellow-100 text-yellow-900 dark:bg-yellow-500/15 dark:text-yellow-300",
  transport: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  utilities: "bg-lime-100 text-lime-900 dark:bg-lime-500/15 dark:text-lime-300",
  communication: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
  housing: "bg-stone-200 text-stone-800 dark:bg-stone-500/20 dark:text-stone-300",
  education: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300",
};

/**
 * The home page's prices section: everyday prices as a carousel of tiles, with
 * the visitor's city and currency (shared with the Prices page) and a link to
 * all prices. It uses the Prices page's data, and hides itself when there are
 * no prices or they cannot be loaded.
 */
export function HomePrices() {
  const { t, language } = useLanguage();
  const city = usePreferencesStore((state) => state.priceCity);
  const setCity = usePreferencesStore((state) => state.setPriceCity);
  const chosenCurrency = usePreferencesStore((state) => state.priceCurrency);
  const setCurrency = usePreferencesStore((state) => state.setPriceCurrency);
  const [tab, setTab] = useState<Tab>("popular");
  // Moves by itself, pausing while hovered or touched; stays still for reduced motion.
  const autoplay = useRef(
    Autoplay({
      delay: 3500,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
      playOnInit:
        typeof window === "undefined" ||
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    }),
  );

  const board = useQuery({
    queryKey: queryKeys.priceBoard(city),
    queryFn: () => fetchPriceBoard(city),
    placeholderData: (previous) => previous,
    staleTime: 5 * 60_000,
  });
  const data = board.data;
  const money = useCurrency(data?.rates, chosenCurrency);
  const priced = useMemo(() => (data?.items ?? []).filter((item) => item.latest), [data]);

  const cardsFor = (value: Tab): BoardItem[] =>
    value === "popular"
      ? POPULAR.map((id) => priced.find((item) => item.id === id)).filter(
          (item): item is BoardItem => Boolean(item),
        )
      : priced.filter((item) => item.group_id === (value as PriceGroup)).slice(0, MAX_CARDS);
  // Only tabs with something to show; "Popular" needs at least two tiles.
  const tabs = TABS.filter((value) => cardsFor(value).length >= (value === "popular" ? 2 : 1));
  const active = tabs.includes(tab) ? tab : tabs[0];
  const cards = active ? cardsFor(active) : [];

  // Nothing to show (no prices yet, or the board failed): no empty box on the home page.
  if (!board.isPending && cards.length === 0) return null;

  return (
    <section aria-labelledby="home-prices-heading" className="page-container mt-12 sm:mt-16">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="home-prices-heading"
              className="font-display text-2xl font-semibold text-t-ink sm:text-3xl"
            >
              {t("cprice.title")}
            </h2>
            {data?.updated_on && (
              <p className="mt-1 text-sm text-t-muted">
                {t("cprice.updated", { date: formatDay(data.updated_on) })}
              </p>
            )}
          </div>
          <Link
            to="/prices"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary hover:underline"
          >
            {t("cprice.allPrices")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {tabs.length > 1 ? (
            <div role="group" aria-label={t("cprice.groups")} className="flex flex-wrap gap-1.5">
              {tabs.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={value === active}
                  onClick={() => setTab(value)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors",
                    value === active ? "bg-t-primary text-white" : "text-t-ink hover:bg-t-surface",
                  )}
                >
                  {value !== "popular" && <GroupIcon group={value} className="h-3.5 w-3.5" />}
                  {value === "popular" ? t("cprice.popular") : t(groupKey(value))}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">{t("cprice.city")}</span>
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
                aria-hidden
              />
              <select
                value={data?.location.id ?? city}
                onChange={(event) => setCity(event.target.value)}
                className="h-9 rounded-full border border-t-border bg-t-surface pl-9 pr-3 text-sm font-medium text-t-ink outline-none focus-visible:ring-2 focus-visible:ring-t-primary"
              >
                {(data?.locations ?? []).map((place) => (
                  <option key={place.id} value={place.id}>
                    {localName(place, language)}
                  </option>
                ))}
                {!data && <option value={city}>…</option>}
              </select>
            </label>
            <CurrencySwitch value={money.currency} options={money.options} onChange={setCurrency} />
          </div>
        </div>

        {board.isPending ? (
          <div className="mt-4 flex gap-4 overflow-hidden" aria-hidden>
            {[0, 1, 2, 3, 4].map((key) => (
              <div
                key={key}
                className="h-16 shrink-0 basis-[80%] animate-pulse rounded-2xl bg-t-surface sm:basis-[48%] lg:basis-[25%]"
              />
            ))}
          </div>
        ) : (
          <Carousel
            // A new tab starts again from its first tile.
            key={`${active}-${data?.location.id}`}
            opts={{ align: "start", loop: cards.length > 5 }}
            plugins={[autoplay.current]}
            aria-label={active === "popular" ? t("cprice.popular") : t(groupKey(active!))}
            className="mt-4 cursor-grab touch-pan-y active:cursor-grabbing"
          >
            <CarouselContent className="-ml-3 py-2">
              {cards.map((item) => (
                <CarouselItem
                  key={item.id}
                  className="basis-[80%] pl-3 sm:basis-[48%] md:basis-[36%] lg:basis-[25%]"
                >
                  <PriceTile item={item} money={money} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="-left-4 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
            <CarouselNext className="-right-4 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
          </Carousel>
        )}
      </div>
    </section>
  );
}

/** One price as a compact card, like the forex cards: group badge, name and unit, price and change. */
function PriceTile({ item, money }: { item: BoardItem; money: ReturnType<typeof useCurrency> }) {
  const { t, language } = useLanguage();
  const latest = item.latest!;
  const change = percentChange(item.previous?.price, latest.price);
  return (
    <article className="relative flex h-full items-center gap-3 rounded-2xl border border-t-border bg-t-surface p-3 shadow-[var(--ank-elev)] transition-[border-color,box-shadow] duration-300 hover:border-t-primary/40 hover:shadow-[var(--ank-elev-hover)]">
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-full",
          GROUP_TINT[item.group_id],
        )}
        aria-hidden
      >
        <GroupIcon group={item.group_id} className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-bold leading-snug text-t-ink">
          {/* The whole card opens the item's page; a drag of the carousel does not count as a click. */}
          <Link
            to="/prices/$itemId"
            params={{ itemId: item.id }}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-t-primary"
          >
            {localName(item, language)}
          </Link>
        </h3>
        <p className="truncate text-xs text-t-muted">{t(unitKey(item.unit))}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-base font-bold tabular-nums leading-tight text-t-ink">
          {money.format(latest.price)}
        </p>
        {change !== null && change !== 0 && (
          <p
            className={cn(
              "text-xs font-semibold tabular-nums",
              change > 0
                ? "text-orange-800 dark:text-orange-300"
                : "text-blue-800 dark:text-blue-300",
            )}
          >
            {change > 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
          </p>
        )}
      </div>
    </article>
  );
}
