import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, BadgeCheck, ExternalLink } from "lucide-react";
import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { fetchItemPrices, type ItemPrices } from "@/features/prices/api/prices.api";
import { CurrencySwitch } from "@/features/prices/components/currency-switch";
import { ItemImage } from "@/features/prices/components/item-image";
import {
  formatDay,
  formatEtb,
  localName,
  percentChange,
  unitKey,
  useCurrency,
} from "@/features/prices/lib/price-display";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/shared/components/ui/chart";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { dateFormat } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

const MONTHS = 24;
/** At most this many places get a line, so the chart stays readable. */
const MAX_LINES = 6;
/** Line colours that stay apart for common colour-vision differences. */
const COLORS = ["#2a62c9", "#e85e00", "#0f8a5f", "#8e44ad", "#a16207", "#c2185b"];
const axisDay = dateFormat({ month: "short", year: "2-digit", timeZone: "UTC" });

type Place = ItemPrices["locations"][number];

/** One item across every place: its price now and over the last two years. */
export function ItemPricePage({ itemId }: { itemId: string }) {
  const { t, language } = useLanguage();
  const city = usePreferencesStore((state) => state.priceCity);
  const chosenCurrency = usePreferencesStore((state) => state.priceCurrency);
  const setCurrency = usePreferencesStore((state) => state.setPriceCurrency);
  const query = useQuery({
    queryKey: queryKeys.itemPrices(itemId, MONTHS),
    queryFn: () => fetchItemPrices(itemId, MONTHS),
    retry: (count, error) =>
      !(error instanceof ApiRequestError && error.status === 404) && count < 2,
  });
  const data = query.data;
  const money = useCurrency(data?.rates, chosenCurrency);
  const missing = query.error instanceof ApiRequestError && query.error.status === 404;

  // The trader's city and the national price first, then the places with the most prices.
  const charted = useMemo(() => {
    const places = [...(data?.locations ?? [])].filter((place) => place.history.length > 0);
    const rank = (place: Place) => (place.id === city ? 0 : place.national ? 1 : 2);
    return places
      .sort((a, b) => rank(a) - rank(b) || b.history.length - a.history.length)
      .slice(0, MAX_LINES);
  }, [data, city]);
  const points = useMemo(() => {
    const byDay = new Map<string, Record<string, number | string>>();
    for (const place of charted) {
      for (const point of place.history) {
        const row = byDay.get(point.date) ?? {
          date: point.date,
          time: Date.parse(`${point.date}T00:00:00Z`),
        };
        row[place.id] = Number(money.convert(point.price).toFixed(2));
        byDay.set(point.date, row);
      }
    }
    return [...byDay.values()].sort((a, b) => (a["time"] as number) - (b["time"] as number));
  }, [charted, money]);
  const config: ChartConfig = Object.fromEntries(
    charted.map((place, index) => [
      place.id,
      { label: localName(place, language), color: COLORS[index]! },
    ]),
  );
  const name = data ? localName(data.item, language) : "";
  // The headline price: the visitor's city, else the national price, else the first place.
  const here =
    data?.locations.find((place) => place.id === city) ??
    data?.locations.find((place) => place.national) ??
    data?.locations[0];
  const hereChange = here ? percentChange(here.history.at(-2)?.price, here.latest.price) : null;

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="pb-24 sm:pb-32">
        <div className="page-container max-w-4xl pt-6 sm:pt-8">
          <Link
            to="/prices"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-t-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> {t("cprice.allPrices")}
          </Link>

          {query.isPending ? (
            <div className="mt-6 space-y-3">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-60 w-full" />
            </div>
          ) : missing ? (
            <p className="mt-8 rounded-xl border border-t-border bg-t-surface p-8 text-center text-t-ink">
              {t("cprice.itemMissing")}
            </p>
          ) : !data ? (
            <div className="mt-8 rounded-xl border border-t-border bg-t-surface p-8 text-center">
              <p className="font-medium text-t-ink">{t("cprice.loadFailed")}</p>
              <button
                type="button"
                onClick={() => void query.refetch()}
                className="mt-3 h-9 rounded-lg px-4 text-sm font-semibold text-t-primary ring-1 ring-inset ring-t-border hover:bg-t-bg"
              >
                {t("cprice.retry")}
              </button>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-start gap-4">
                  <ItemImage
                    src={data.item.image_url}
                    group={data.item.group_id}
                    className="h-20 w-20 rounded-2xl sm:h-24 sm:w-24"
                    iconClassName="h-8 w-8"
                  />
                  <div>
                    <h1 className="font-display text-3xl font-semibold tracking-tight text-t-ink">
                      {name}
                    </h1>
                    <p className="mt-1 text-t-muted">
                      {t(unitKey(data.item.unit))}
                      {data.item.note ? ` · ${data.item.note}` : ""}
                    </p>
                    {here && (
                      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="text-3xl font-semibold tabular-nums text-t-ink">
                          {money.format(here.latest.price)}
                        </span>
                        {hereChange !== null && hereChange !== 0 && (
                          <span
                            className={
                              hereChange > 0
                                ? "text-sm font-medium text-orange-800 dark:text-orange-300"
                                : "text-sm font-medium text-blue-800 dark:text-blue-300"
                            }
                          >
                            {t(hereChange > 0 ? "cprice.up" : "cprice.down", {
                              pct: Math.abs(hereChange).toFixed(1),
                              since: "",
                            }).trim()}
                          </span>
                        )}
                        <span className="text-sm text-t-muted">
                          {localName(here, language)} · {formatDay(here.latest.observed_on)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
                <CurrencySwitch
                  value={money.currency}
                  options={money.options}
                  onChange={setCurrency}
                />
              </div>

              <section className="mt-6 rounded-xl border border-t-border bg-t-surface p-4 sm:p-5">
                <h2 className="text-base font-semibold text-t-ink">{t("cprice.history")}</h2>
                {points.length < 2 ? (
                  <p className="py-10 text-center text-sm text-t-muted">
                    {t("cprice.historyEmpty")}
                  </p>
                ) : (
                  <>
                    <ChartContainer
                      config={config}
                      className="mt-3 aspect-auto h-60 w-full [&_.recharts-cartesian-axis-tick_text]:fill-[var(--t-muted)]"
                    >
                      <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid
                          vertical={false}
                          stroke="var(--t-border)"
                          strokeOpacity={0.7}
                        />
                        <XAxis
                          dataKey="time"
                          type="number"
                          scale="time"
                          domain={["dataMin", "dataMax"]}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(value: number) => axisDay.format(new Date(value))}
                          minTickGap={24}
                        />
                        <YAxis
                          width={56}
                          tickLine={false}
                          axisLine={false}
                          domain={["auto", "auto"]}
                        />
                        <ChartTooltip
                          cursor={{ stroke: "var(--t-muted)", strokeDasharray: "3 3" }}
                          content={
                            <Tip
                              places={charted}
                              format={(value) =>
                                money.format(money.rate ? value * money.rate.rate : value)
                              }
                            />
                          }
                        />
                        {charted.map((place, index) => (
                          <Line
                            key={place.id}
                            dataKey={place.id}
                            stroke={COLORS[index]}
                            strokeWidth={2}
                            dot={{ r: 2.5 }}
                            connectNulls
                            isAnimationActive={false}
                          />
                        ))}
                      </LineChart>
                    </ChartContainer>
                    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-t-ink">
                      {charted.map((place, index) => (
                        <li key={place.id} className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: COLORS[index] }}
                            aria-hidden
                          />
                          {localName(place, language)}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>

              <section className="mt-6 overflow-hidden rounded-xl border border-t-border bg-t-surface">
                <h2 className="border-b border-t-border px-4 py-3 text-base font-semibold text-t-ink sm:px-5">
                  {t("cprice.byCity")}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-xs text-t-ink/75">
                      <tr>
                        <th scope="col" className="px-4 py-2 font-medium sm:px-5">
                          {t("cprice.city")}
                        </th>
                        <th scope="col" className="px-4 py-2 text-right font-medium">
                          {t("cprice.price")}
                        </th>
                        <th scope="col" className="px-4 py-2 font-medium">
                          {t("cprice.date")}
                        </th>
                        <th scope="col" className="hidden px-4 py-2 font-medium sm:table-cell">
                          {t("cprice.source")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.locations.map((place) => (
                        <tr key={place.id} className="border-t border-t-border">
                          <th
                            scope="row"
                            className="px-4 py-3 text-left font-medium text-t-ink sm:px-5"
                          >
                            {localName(place, language)}
                            {place.latest.kind === "official" && (
                              <span
                                className="ml-2 inline-flex items-center gap-1 align-middle text-xs font-medium text-blue-800 dark:text-blue-300"
                                title={t("cprice.officialHint")}
                              >
                                <BadgeCheck className="h-3.5 w-3.5" aria-hidden />{" "}
                                {t("cprice.official")}
                              </span>
                            )}
                          </th>
                          <td className="px-4 py-3 text-right">
                            <span className="font-semibold tabular-nums text-t-ink">
                              {money.format(place.latest.price)}
                            </span>
                            {money.rate && (
                              <span className="block text-xs tabular-nums text-t-muted">
                                {formatEtb(place.latest.price)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-t-muted sm:whitespace-nowrap">
                            {formatDay(place.latest.observed_on)}
                            {place.stale && (
                              <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden />{" "}
                                {t("cprice.stale")}
                              </span>
                            )}
                            {/* Phones have no room for a Source column. */}
                            <span className="mt-0.5 block whitespace-normal text-xs sm:hidden">
                              <SourceLink latest={place.latest} />
                            </span>
                          </td>
                          <td className="hidden px-4 py-3 text-t-muted sm:table-cell">
                            <SourceLink latest={place.latest} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <p className="mt-6 text-xs text-t-muted">{t("cprice.disclaimer")}</p>
            </>
          )}
        </div>
      </main>
    </MarketplaceShell>
  );
}

function SourceLink({ latest }: { latest: Place["latest"] }) {
  if (!latest.source_url) return <>{latest.source_name}</>;
  return (
    <a
      href={latest.source_url}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-0.5 text-t-primary hover:underline"
    >
      {latest.source_name}
      <ExternalLink className="h-3 w-3" aria-hidden />
    </a>
  );
}

function Tip({
  active,
  payload,
  places,
  format,
}: {
  active?: boolean;
  payload?: { payload?: Record<string, number | string> }[];
  places: Place[];
  format: (value: number) => string;
}) {
  const { language } = useLanguage();
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="min-w-44 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-t-ink">{formatDay(point["date"] as string)}</p>
      {places.map((place, index) =>
        typeof point[place.id] === "number" ? (
          <div key={place.id} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-t-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: COLORS[index] }}
                aria-hidden
              />
              {localName(place, language)}
            </span>
            <span className="font-semibold tabular-nums text-t-ink">
              {format(point[place.id] as number)}
            </span>
          </div>
        ) : null,
      )}
    </div>
  );
}
