import { useQuery } from "@tanstack/react-query";
import { MapPin, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { fetchPriceBoard, type BoardItem, type PriceGroup } from "@/features/prices/api/prices.api";
import { CurrencySwitch } from "@/features/prices/components/currency-switch";
import { GroupIcon } from "@/features/prices/components/group-icon";
import { PriceGlance } from "@/features/prices/components/price-glance";
import { PriceRow } from "@/features/prices/components/price-row";
import {
  formatDay,
  groupKey,
  HEADLINE_ITEMS,
  localName,
  useCurrency,
} from "@/features/prices/lib/price-display";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { dateFormat, numberFormat } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

const DEFAULT_CITY = "addis-ababa";
const rateNumber = numberFormat({ maximumFractionDigits: 2 });
const rateDay = dateFormat({ day: "numeric", month: "short", timeZone: "Africa/Addis_Ababa" });

/**
 * The public Prices page: fuel, food and more for one city, in birr or a
 * foreign currency, each with its change, trend, date and source.
 */
export function PricesPage() {
  const { t, language } = useLanguage();
  const city = usePreferencesStore((state) => state.priceCity);
  const setCity = usePreferencesStore((state) => state.setPriceCity);
  const chosenCurrency = usePreferencesStore((state) => state.priceCurrency);
  const setCurrency = usePreferencesStore((state) => state.setPriceCurrency);
  const [group, setGroup] = useState<PriceGroup | "all" | null>(null);
  const [query, setQuery] = useState("");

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
  const groups = (data?.groups ?? []).filter((value) => counts.has(value));
  // "all", or one group; a group that has no prices here falls back to the first one.
  const active: PriceGroup | "all" | null =
    group === "all" || (group && groups.includes(group)) ? group : (groups[0] ?? null);
  const needle = query.trim().toLowerCase();
  // A search looks through every group, in every language's name and the note.
  const shown = needle
    ? priced.filter((item) =>
        [item.name, item.name_am, item.name_om, item.name_ti, item.note].some((text) =>
          text?.toLowerCase().includes(needle),
        ),
      )
    : active === "all"
      ? priced
      : priced.filter((item) => item.group_id === active);
  const sections = groups
    .map((value) => ({ group: value, items: shown.filter((item) => item.group_id === value) }))
    .filter((section) => section.items.length > 0);
  const headline = HEADLINE_ITEMS.map((id) => priced.find((item) => item.id === id)).filter(
    (item): item is BoardItem => Boolean(item),
  );
  const cityName = data ? localName(data.location, language) : "";
  const sources = [
    ...new Map(shown.map((item) => [item.latest!.source_name, item.latest!.source_url])).entries(),
  ];

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-24 sm:pb-32">
        <div className="page-container max-w-4xl pt-4 sm:pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-t-ink sm:text-4xl">
              {t("cprice.title")}
            </h1>
            {data?.updated_on && (
              <p className="text-sm text-t-muted">
                {t("cprice.updated", { date: formatDay(data.updated_on) })}
              </p>
            )}
          </div>

          {/* City and currency on one line; the rate shows only when converting. */}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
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
            <CurrencySwitch value={money.currency} options={money.options} onChange={setCurrency} />
            {money.rate && (
              <p
                className="text-xs text-t-muted"
                title={t("cprice.rateNote", {
                  code: money.currency,
                  rate: rateNumber.format(money.rate.rate),
                  date: rateDay.format(new Date(money.rate.effective_at)),
                })}
              >
                {t("cprice.rate", {
                  code: money.currency,
                  rate: rateNumber.format(money.rate.rate),
                })}
              </p>
            )}
          </div>

          {!needle && <PriceGlance items={headline} money={money} />}

          {priced.length > 0 && (
            <div className="mt-6 space-y-3">
              <label className="relative block max-w-md">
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
              {groups.length > 1 && !needle && (
                // One scrolling row on phones; wraps on wider screens.
                <div
                  role="group"
                  aria-label={t("cprice.groups")}
                  className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
                >
                  {(["all", ...groups] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={value === active}
                      onClick={() => setGroup(value)}
                      className={cn(
                        "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-colors",
                        value === active
                          ? "bg-t-primary text-white"
                          : "bg-t-surface text-t-ink ring-1 ring-inset ring-t-border hover:bg-t-bg",
                      )}
                    >
                      <GroupIcon group={value} className="h-4 w-4" />
                      {value === "all" ? t("cprice.all") : t(groupKey(value))}
                      <span
                        className={cn(
                          "text-xs font-medium tabular-nums",
                          value === active ? "text-white" : "text-t-muted",
                        )}
                      >
                        {value === "all" ? priced.length : counts.get(value)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {needle && (
                <p className="text-sm text-t-muted" aria-live="polite">
                  {t("cprice.results", { count: shown.length })}
                </p>
              )}
            </div>
          )}

          <section aria-busy={board.isFetching} className="mt-4">
            {board.isPending ? (
              <div className="space-y-2 rounded-xl border border-t-border bg-t-surface p-4">
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} className="h-16 w-full" />
                ))}
              </div>
            ) : board.error && !data ? (
              <div className="rounded-xl border border-t-border bg-t-surface p-8 text-center">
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
              <p className="rounded-xl border border-t-border bg-t-surface p-8 text-center text-t-muted">
                {t("cprice.none")}
              </p>
            ) : sections.length === 0 ? (
              <p className="rounded-xl border border-t-border bg-t-surface p-8 text-center text-t-muted">
                {t("cprice.noMatch", { query: query.trim(), city: cityName })}
              </p>
            ) : (
              <div className="space-y-6">
                {sections.map((section) => (
                  <div key={section.group}>
                    {/* With one group picked the pill already names it; keep the heading for screen readers. */}
                    <h2
                      className={cn(
                        "mb-2 flex items-center gap-2 text-base font-semibold text-t-ink",
                        sections.length === 1 && !needle && active !== "all" && "sr-only",
                      )}
                    >
                      <GroupIcon group={section.group} className="h-4 w-4 text-t-muted" />
                      {t(groupKey(section.group))}
                    </h2>
                    <ul className="divide-y divide-t-border overflow-hidden rounded-xl border border-t-border bg-t-surface">
                      {section.items.map((item) => (
                        <PriceRow key={item.id} item={item} money={money} city={cityName} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>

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
