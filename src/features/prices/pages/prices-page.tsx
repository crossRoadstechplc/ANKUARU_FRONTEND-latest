import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Equal,
  Info,
  LayoutGrid,
  List,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Star,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { fetchPriceBoard, type BoardItem, type PriceGroup } from "@/features/prices/api/prices.api";
import { ChangePill } from "@/features/prices/components/change-pill";
import { CurrencySwitch } from "@/features/prices/components/currency-switch";
import { GroupIcon } from "@/features/prices/components/group-icon";
import { ItemImage } from "@/features/prices/components/item-image";
import { PriceTile } from "@/features/prices/components/price-tile";
import { Sparkline } from "@/features/prices/components/sparkline";
import {
  formatDay,
  groupKey,
  localName,
  percentChange,
  unitKey,
  useCurrency,
} from "@/features/prices/lib/price-display";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { dateFormat, numberFormat } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

const DEFAULT_CITY = "addis-ababa";
const PAGE_SIZE = 12;
const rateNumber = numberFormat({ maximumFractionDigits: 2 });
const rateDay = dateFormat({ day: "numeric", month: "short", timeZone: "Africa/Addis_Ababa" });

/** "all", "favorites" or one group. */
type Category = PriceGroup | "all" | "favorites";

/**
 * The public Prices page: counts of rising, falling and unchanged prices, a
 * category list (with the visitor's starred items), and the prices of one city
 * as a table or cards, in birr or a foreign currency.
 */
export function PricesPage() {
  const { t, language } = useLanguage();
  const city = usePreferencesStore((state) => state.priceCity);
  const setCity = usePreferencesStore((state) => state.setPriceCity);
  const chosenCurrency = usePreferencesStore((state) => state.priceCurrency);
  const setCurrency = usePreferencesStore((state) => state.setPriceCurrency);
  const favorites = usePreferencesStore((state) => state.priceFavorites);
  const toggleFavorite = usePreferencesStore((state) => state.togglePriceFavorite);
  const view = usePreferencesStore((state) => state.priceView);
  const setView = usePreferencesStore((state) => state.setPriceView);
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const board = useQuery({
    queryKey: queryKeys.priceBoard(city),
    queryFn: () => fetchPriceBoard(city),
    placeholderData: (previous) => previous,
    retry: (count, error) =>
      !(error instanceof ApiRequestError && error.status === 404) && count < 2,
  });
  // A remembered city that is no longer on the board: go back to Addis Ababa.
  const missingCity = board.error instanceof ApiRequestError && board.error.status === 404;
  useEffect(() => {
    if (missingCity && city !== DEFAULT_CITY) setCity(DEFAULT_CITY);
  }, [missingCity, city, setCity]);

  const data = board.data;
  const money = useCurrency(data?.rates, chosenCurrency);
  const priced = useMemo(() => (data?.items ?? []).filter((item) => item.latest), [data]);
  const counts = useMemo(() => {
    const map = new Map<PriceGroup, number>();
    for (const item of priced) map.set(item.group_id, (map.get(item.group_id) ?? 0) + 1);
    return map;
  }, [priced]);
  const stats = useMemo(() => {
    let up = 0;
    let down = 0;
    let same = 0;
    for (const item of priced) {
      const change = percentChange(item.previous?.price, item.latest!.price);
      if (change === null || Math.abs(change) < 0.05) same += 1;
      else if (change > 0) up += 1;
      else down += 1;
    }
    return { up, down, same };
  }, [priced]);
  const groups = (data?.groups ?? []).filter((value) => counts.has(value));
  const active: Category =
    category === "all" || category === "favorites" || groups.includes(category) ? category : "all";

  const needle = query.trim().toLowerCase();
  // A search looks through every category, in every language's name and the note.
  const shown = needle
    ? priced.filter((item) =>
        [item.name, item.name_am, item.name_om, item.name_ti, item.note].some((text) =>
          text?.toLowerCase().includes(needle),
        ),
      )
    : active === "all"
      ? priced
      : active === "favorites"
        ? priced.filter((item) => favorites.includes(item.id))
        : priced.filter((item) => item.group_id === active);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  // Back to the first page whenever the list itself changes.
  useEffect(() => setPage(1), [active, needle, city]);

  const cityName = data ? localName(data.location, language) : "";
  const nationalCount = shown.filter((item) => item.from_national).length;
  const mixed = nationalCount > 0 && nationalCount < shown.length;
  const sources = [
    ...new Map(rows.map((item) => [item.latest!.source_name, item.latest!.source_url])).entries(),
  ];

  const star = (item: BoardItem) => (
    <FavoriteStar
      name={localName(item, language)}
      on={favorites.includes(item.id)}
      onToggle={() => toggleFavorite(item.id)}
    />
  );

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-24 sm:pb-32">
        <div className="page-container max-w-7xl pt-4 sm:pt-6">
          {/* Title, then city and currency */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-t-ink sm:text-4xl">
                {t("cprice.title")}
              </h1>
              {data?.updated_on && (
                <p className="mt-1 text-sm text-t-muted">
                  {t("cprice.updated", { date: formatDay(data.updated_on) })}
                </p>
              )}
            </div>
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
                  className="h-10 min-w-44 rounded-lg border border-t-border bg-t-surface pl-9 pr-3 text-sm font-medium text-t-ink outline-none focus-visible:ring-2 focus-visible:ring-t-primary"
                >
                  {(data?.locations ?? []).map((place) => (
                    <option key={place.id} value={place.id}>
                      {localName(place, language)}
                    </option>
                  ))}
                  {!data && <option value={city}>…</option>}
                </select>
              </label>
              <CurrencySwitch
                value={money.currency}
                options={money.options}
                onChange={setCurrency}
              />
            </div>
          </div>
          {money.rate && (
            <p
              className="mt-2 text-right text-xs text-t-muted"
              title={t("cprice.rateNote", {
                code: money.currency,
                rate: rateNumber.format(money.rate.rate),
                date: rateDay.format(new Date(money.rate.effective_at)),
              })}
            >
              {t("cprice.rate", { code: money.currency, rate: rateNumber.format(money.rate.rate) })}
            </p>
          )}

          {/* At-a-glance counts */}
          {priced.length > 0 && (
            <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                icon={Package}
                tone="bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300"
                value={priced.length}
                label={t("cprice.statProducts")}
              />
              <StatCard
                icon={TrendingUp}
                tone="bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                value={stats.up}
                label={t("cprice.statUp")}
              />
              <StatCard
                icon={TrendingDown}
                tone="bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300"
                value={stats.down}
                label={t("cprice.statDown")}
              />
              <StatCard
                icon={Equal}
                tone="bg-t-bg text-t-muted ring-1 ring-inset ring-t-border"
                value={stats.same}
                label={t("cprice.statSame")}
              />
            </ul>
          )}

          {board.isPending ? (
            <div className="mt-5 space-y-2 rounded-2xl border border-t-border bg-t-surface p-4">
              {[0, 1, 2, 3, 4].map((row) => (
                <Skeleton key={row} className="h-12 w-full" />
              ))}
            </div>
          ) : board.error && !data ? (
            <div className="mt-5 rounded-2xl border border-t-border bg-t-surface p-8 text-center">
              <p className="font-medium text-t-ink">{t("cprice.loadFailed")}</p>
              <button
                type="button"
                onClick={() => void board.refetch()}
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-t-primary ring-1 ring-inset ring-t-border hover:bg-t-bg"
              >
                <RefreshCw className="h-4 w-4" aria-hidden /> {t("cprice.retry")}
              </button>
            </div>
          ) : priced.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-t-border bg-t-surface p-8 text-center text-t-muted">
              {t("cprice.none")}
            </p>
          ) : (
            <div className="mt-5 grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
              {/* Categories: a sidebar on wide screens, a scrolling row on phones */}
              <nav
                aria-label={t("cprice.categories")}
                className="lg:sticky lg:top-24 lg:self-start lg:rounded-2xl lg:border lg:border-t-border lg:bg-t-surface lg:p-3"
              >
                <h2 className="mb-2 hidden px-2 text-base font-bold text-t-ink lg:block">
                  {t("cprice.categories")}
                </h2>
                <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
                  {(["all", "favorites", ...groups] as Category[]).map((value) => {
                    const selected = value === active && !needle;
                    const count =
                      value === "all"
                        ? priced.length
                        : value === "favorites"
                          ? priced.filter((item) => favorites.includes(item.id)).length
                          : counts.get(value);
                    return (
                      <li key={value} className="shrink-0">
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            setCategory(value);
                            setQuery("");
                          }}
                          className={cn(
                            "flex h-9 w-full items-center gap-2.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors lg:h-10 lg:rounded-lg",
                            selected
                              ? "bg-t-primary text-white lg:bg-green-100 lg:font-semibold lg:text-green-900 dark:lg:bg-green-500/15 dark:lg:text-green-200"
                              : "bg-t-surface text-t-ink ring-1 ring-inset ring-t-border hover:bg-t-bg lg:bg-transparent lg:ring-0",
                          )}
                        >
                          {value === "all" ? (
                            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden />
                          ) : value === "favorites" ? (
                            <Star className="h-4 w-4 shrink-0" aria-hidden />
                          ) : (
                            <GroupIcon group={value} className="h-4 w-4 shrink-0" />
                          )}
                          <span className="flex-1 text-left">
                            {value === "all"
                              ? t("cprice.allProducts")
                              : value === "favorites"
                                ? t("cprice.favorites")
                                : t(groupKey(value))}
                          </span>
                          <span
                            className={cn(
                              "text-xs tabular-nums",
                              selected ? "text-white lg:text-green-900" : "text-t-muted",
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Search, layout switch and the prices */}
              <section
                aria-label={t("cprice.title")}
                className="min-w-0 rounded-2xl border border-t-border bg-t-surface p-3 sm:p-4"
              >
                <div className="flex items-center gap-2">
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">{t("cprice.search")}</span>
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
                      aria-hidden
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={t("cprice.searchPlaceholder")}
                      className="h-10 w-full rounded-lg border border-t-border bg-t-surface pl-9 pr-3 text-sm text-t-ink outline-none placeholder:text-t-muted focus-visible:ring-2 focus-visible:ring-t-primary"
                    />
                  </label>
                  <div
                    role="radiogroup"
                    aria-label={t("cprice.layout")}
                    className="flex shrink-0 rounded-lg border border-t-border p-0.5"
                  >
                    {(
                      [
                        ["list", List, t("cprice.layoutList")],
                        ["grid", LayoutGrid, t("cprice.layoutGrid")],
                      ] as const
                    ).map(([value, Icon, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={view === value}
                        aria-label={label}
                        title={label}
                        onClick={() => setView(value)}
                        className={cn(
                          "grid h-8 w-9 place-items-center rounded-md transition-colors",
                          view === value
                            ? "bg-t-primary text-white"
                            : "text-t-muted hover:bg-t-bg hover:text-t-ink",
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden />
                      </button>
                    ))}
                  </div>
                </div>

                {nationalCount > 0 && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-t-muted">
                    <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    {t("cprice.nationalNote", { city: cityName })}
                  </p>
                )}

                {rows.length === 0 ? (
                  <p className="py-12 text-center text-sm text-t-muted">
                    {needle
                      ? t("cprice.noMatch", { query: query.trim(), city: cityName })
                      : active === "favorites"
                        ? t("cprice.noFavorites")
                        : t("cprice.none")}
                  </p>
                ) : view === "grid" ? (
                  <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {rows.map((item) => (
                      <li key={item.id}>
                        <PriceTile
                          item={item}
                          money={money}
                          markNational={mixed}
                          action={star(item)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <PriceTable rows={rows} money={money} markNational={mixed} star={star} />
                )}

                {pages > 1 && <Pager page={current} pages={pages} onPage={setPage} />}
              </section>
            </div>
          )}

          <footer className="mt-6 text-xs text-t-muted">
            {t("cprice.disclaimer")}
            {sources.length > 0 && (
              <>
                {" "}
                {t("cprice.source")}:{" "}
                {sources.map(([name, url], index) => (
                  <span key={name}>
                    {index > 0 && ", "}
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-t-primary hover:underline"
                      >
                        {name}
                      </a>
                    ) : (
                      name
                    )}
                  </span>
                ))}
                .
              </>
            )}
          </footer>
        </div>
      </main>
    </MarketplaceShell>
  );
}

function StatCard({
  icon: Icon,
  tone,
  value,
  label,
}: {
  icon: LucideIcon;
  tone: string;
  value: number;
  label: string;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-t-border bg-t-surface p-3 sm:gap-4 sm:p-4">
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", tone)}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="min-w-0">
        <span className="block text-2xl font-bold tabular-nums leading-none text-t-ink">
          {value}
        </span>
        <span className="mt-1 block truncate text-sm text-t-muted">{label}</span>
      </p>
    </li>
  );
}

/** The list layout: product, unit, price, previous price, change, trend and a star. */
function PriceTable({
  rows,
  money,
  markNational,
  star,
}: {
  rows: BoardItem[];
  money: ReturnType<typeof useCurrency>;
  markNational: boolean;
  star: (item: BoardItem) => React.ReactNode;
}) {
  const { t, language } = useLanguage();
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-t-border">
      <table className="w-full text-sm">
        <thead className="bg-t-bg text-left text-xs font-semibold text-t-ink">
          <tr>
            <th scope="col" className="px-3 py-2.5 sm:px-4">
              {t("cprice.product")}
            </th>
            <th scope="col" className="hidden px-3 py-2.5 md:table-cell">
              {t("cprice.unit")}
            </th>
            <th scope="col" className="px-3 py-2.5 text-right">
              {t("cprice.price")} ({money.currency})
            </th>
            <th scope="col" className="hidden px-3 py-2.5 text-right md:table-cell">
              {t("cprice.previous")}
            </th>
            <th scope="col" className="hidden px-3 py-2.5 sm:table-cell">
              {t("cprice.change")}
            </th>
            <th scope="col" className="hidden px-3 py-2.5 lg:table-cell">
              {t("cprice.trend")}
            </th>
            <th scope="col" className="w-10 px-2 py-2.5">
              <span className="sr-only">{t("cprice.favorites")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const latest = item.latest!;
            const change = percentChange(item.previous?.price, latest.price);
            const since = item.previous
              ? t("cprice.since", { date: formatDay(item.previous.observed_on) })
              : "";
            return (
              <tr
                key={item.id}
                className="group relative border-t border-t-border transition-colors hover:bg-t-bg/60"
              >
                <td className="px-3 py-2.5 sm:px-4">
                  <div className="flex items-center gap-3">
                    <ItemImage
                      src={item.image_url}
                      group={item.group_id}
                      className="h-10 w-10 rounded-lg"
                      iconClassName="h-4 w-4"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 font-semibold text-t-ink">
                        {/* The whole row opens the item's page; the star sits above it. */}
                        <Link
                          to="/prices/$itemId"
                          params={{ itemId: item.id }}
                          className="after:absolute after:inset-0 group-hover:text-t-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-t-primary"
                        >
                          {localName(item, language)}
                        </Link>
                        {latest.kind === "official" && (
                          <span
                            role="img"
                            aria-label={t("cprice.official")}
                            title={t("cprice.officialHint")}
                            className="relative z-10"
                          >
                            <BadgeCheck
                              className="h-3.5 w-3.5 text-blue-700 dark:text-blue-300"
                              aria-hidden
                            />
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-t-muted">
                        <span className="md:hidden">{t(unitKey(item.unit))}</span>
                        {markNational && item.from_national && (
                          <span>
                            <span className="md:hidden"> · </span>
                            {t("cprice.national")}
                          </span>
                        )}
                        {item.stale && (
                          <span
                            className="font-medium text-amber-800 dark:text-amber-300"
                            title={t("cprice.stale")}
                          >
                            {" "}
                            · {t("cprice.outdated")}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-3 py-2.5 text-t-muted md:table-cell">
                  {t(unitKey(item.unit))}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <span className="text-base font-bold tabular-nums text-t-ink">
                    {money.amount(latest.price)}
                  </span>
                  {/* On phones the change sits under the price. */}
                  <span className="mt-0.5 block sm:hidden">
                    <ChangePill change={change} since={since} />
                  </span>
                </td>
                <td className="hidden px-3 py-2.5 text-right tabular-nums text-t-muted md:table-cell">
                  {item.previous ? money.amount(item.previous.price) : "—"}
                </td>
                <td className="hidden px-3 py-2.5 sm:table-cell">
                  <ChangePill change={change} since={since} />
                </td>
                <td className="hidden px-3 py-2.5 lg:table-cell">
                  <Sparkline points={item.history.map((point) => point.price)} />
                </td>
                <td className="relative z-10 px-2 py-2.5 text-center">{star(item)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FavoriteStar({ name, on, onToggle }: { name: string; on: boolean; onToggle: () => void }) {
  const { t } = useLanguage();
  const label = t(on ? "cprice.unfavorite" : "cprice.favorite", { item: name });
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className="grid h-8 w-8 place-items-center rounded-full text-t-muted transition-colors hover:bg-t-bg hover:text-amber-600"
    >
      <Star className={cn("h-4.5 w-4.5", on && "fill-amber-400 text-amber-500")} aria-hidden />
    </button>
  );
}

/** Page buttons: previous, up to five numbers around the current page, next. */
function Pager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  const { t } = useLanguage();
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, index) => first + index);
  const button =
    "grid h-9 min-w-9 place-items-center rounded-lg border border-t-border px-2 text-sm font-semibold tabular-nums transition-colors disabled:opacity-40";
  return (
    <nav aria-label={t("cprice.pages")} className="mt-4 flex justify-center gap-1.5">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        aria-label={t("cprice.prevPage")}
        className={cn(button, "text-t-ink hover:bg-t-bg")}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </button>
      {numbers.map((number) => (
        <button
          key={number}
          type="button"
          onClick={() => onPage(number)}
          aria-current={number === page ? "page" : undefined}
          className={cn(
            button,
            number === page
              ? "border-t-primary bg-t-primary text-white"
              : "text-t-ink hover:bg-t-bg",
          )}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page === pages}
        aria-label={t("cprice.nextPage")}
        className={cn(button, "text-t-ink hover:bg-t-bg")}
      >
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}
