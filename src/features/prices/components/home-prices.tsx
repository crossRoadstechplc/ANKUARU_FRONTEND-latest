import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight, MapPin } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { fetchPriceBoard, type BoardItem, type PriceGroup } from "@/features/prices/api/prices.api";
import { CurrencySwitch } from "@/features/prices/components/currency-switch";
import { GroupIcon } from "@/features/prices/components/group-icon";
import { ChangePill } from "@/features/prices/components/change-pill";
import { ItemImage } from "@/features/prices/components/item-image";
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
          <div className="mt-4 flex gap-3 overflow-hidden" aria-hidden>
            {[0, 1, 2, 3, 4].map((key) => (
              <div
                key={key}
                className="h-[4.5rem] shrink-0 basis-[80%] animate-pulse rounded-xl bg-t-surface sm:basis-1/2 lg:basis-1/3 xl:basis-1/4"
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
                  className="basis-[80%] pl-3 sm:basis-1/2 lg:basis-1/3 xl:basis-1/4"
                >
                  <HomeTile item={item} money={money} />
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

/** A carousel card: the item's photo (or group icon), name and unit, then the price and its change. */
function HomeTile({ item, money }: { item: BoardItem; money: ReturnType<typeof useCurrency> }) {
  const { t, language } = useLanguage();
  const latest = item.latest!;
  const since = item.previous
    ? t("cprice.since", { date: formatDay(item.previous.observed_on) })
    : "";
  return (
    <article className="relative flex h-full items-center gap-3 rounded-xl border border-t-border bg-t-surface px-3.5 py-2.5 shadow-[var(--ank-elev)] transition-[border-color,box-shadow] duration-300 hover:border-t-primary/40 hover:shadow-[var(--ank-elev-hover)]">
      <ItemImage
        src={item.image_url}
        group={item.group_id}
        className="h-12 w-12 rounded-lg"
        iconClassName="h-6 w-6"
      />
      <div className="min-w-0 flex-1">
        <h3 className="flex items-baseline gap-1.5 text-sm leading-snug">
          {/* The whole card opens the item's page; a drag of the carousel does not count as a click. */}
          <Link
            to="/prices/$itemId"
            params={{ itemId: item.id }}
            className="truncate font-bold text-t-ink after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-t-primary"
          >
            {localName(item, language)}
          </Link>
          <span className="shrink-0 text-xs font-normal text-t-muted">{t(unitKey(item.unit))}</span>
        </h3>
        <p className="mt-1 flex items-center gap-2 whitespace-nowrap">
          <span className="text-base font-bold tabular-nums leading-none text-t-ink">
            {money.format(latest.price)}
          </span>
          <ChangePill change={percentChange(item.previous?.price, latest.price)} since={since} />
        </p>
      </div>
    </article>
  );
}
