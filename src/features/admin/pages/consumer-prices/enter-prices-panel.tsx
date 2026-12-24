import { AlertTriangle, Copy, Eraser, LoaderCircle, Search } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  GROUP_LABELS,
  OFFICIAL_GROUPS,
  PRICE_GROUPS,
  type PriceGroup,
  type PriceKind,
} from "@/features/admin/api/consumer-prices.api";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { btnGhost, btnPrimary } from "@/features/admin/components/page/buttons";
import {
  useLastPrices,
  usePriceItems,
  usePriceLocations,
  usePriceMutations,
} from "@/features/admin/hooks/use-consumer-prices";
import { FormAlert } from "@/features/auth/components/form-alert";
import { cn } from "@/shared/lib/utils";

import {
  addisToday,
  BIG_CHANGE,
  etb,
  isHttps,
  parseMoney,
  percentChange,
  UNIT_LABELS,
} from "./price-format";

type Typed = { price: string; low: string; high: string };
const EMPTY: Typed = { price: "", low: "", high: "" };
const cellInput = cn(inputClass, "h-9 w-28 text-right tabular-nums");

/**
 * The monthly grid: pick a place, group, day and source, then type each item's
 * price. Last prices can be copied in; a big jump from the last price is
 * highlighted. One save sends every typed row; all save or none do.
 */
export function EnterPricesPanel() {
  const items = usePriceItems();
  const locations = usePriceLocations();
  const { save } = usePriceMutations();

  const activeLocations = useMemo(
    () => (locations.data ?? []).filter((location) => location.active),
    [locations.data],
  );
  const [locationId, setLocationId] = useState("");
  const [group, setGroup] = useState<PriceGroup>("fuel");
  const [date, setDate] = useState(addisToday);
  const officialAllowed = OFFICIAL_GROUPS.includes(group);
  const [kind, setKind] = useState<PriceKind>("official");
  const [sourceName, setSourceName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceTouched, setSourceTouched] = useState(false);
  const [typed, setTyped] = useState<Record<string, Typed>>({});
  const [error, setError] = useState("");
  const [badRow, setBadRow] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("");

  // Start on the national place, where fuel prices are set, once the places load.
  useEffect(() => {
    if (locationId || activeLocations.length === 0) return;
    const national = activeLocations.find((location) => location.national);
    setLocationId((national ?? activeLocations[0]!).id);
  }, [activeLocations, locationId]);

  const last = useLastPrices(locationId);
  const lastByItem = useMemo(
    () => new Map((last.data ?? []).map((price) => [price.item_id, price])),
    [last.data],
  );
  const rows = useMemo(
    () => (items.data ?? []).filter((item) => item.active && item.group_id === group),
    [items.data, group],
  );
  // Long groups (food has dozens of items) can be narrowed; typed prices in hidden rows
  // are still saved, and a row with a problem always stays in view.
  const needle = filter.trim().toLowerCase();
  const visibleRows = needle
    ? rows.filter(
        (item) =>
          item.id === badRow ||
          [item.name, item.name_am, item.name_om, item.name_ti, item.note].some((text) =>
            text?.toLowerCase().includes(needle),
          ),
      )
    : rows;
  const groups = PRICE_GROUPS.filter((value) =>
    (items.data ?? []).some((item) => item.active && item.group_id === value),
  );

  // Official prices only exist for fuel, transport fares and utilities.
  useEffect(() => setKind(officialAllowed ? "official" : "observed"), [officialAllowed]);

  // Suggest the source used last time here, until staff type their own.
  useEffect(() => {
    if (sourceTouched) return;
    const previous = rows.map((item) => lastByItem.get(item.id)).find(Boolean);
    setSourceName(previous?.source_name ?? "");
    setSourceUrl(previous?.source_url ?? "");
  }, [rows, lastByItem, sourceTouched]);

  const place = activeLocations.find((location) => location.id === locationId);
  const changePlace = (id: string) => {
    setLocationId(id);
    setTyped({});
    setSourceTouched(false);
    setError("");
    setBadRow(null);
  };
  const type = (itemId: string, field: keyof Typed, value: string) => {
    setTyped((current) => ({
      ...current,
      [itemId]: { ...(current[itemId] ?? EMPTY), [field]: value },
    }));
    setError("");
    setBadRow(null);
    setNotice("");
  };
  const copyLast = () => {
    const next = { ...typed };
    for (const item of rows) {
      const price = lastByItem.get(item.id);
      if (!price) continue;
      next[item.id] = {
        price: String(price.price),
        low: price.price_low === null ? "" : String(price.price_low),
        high: price.price_high === null ? "" : String(price.price_high),
      };
    }
    setTyped(next);
    setNotice("");
  };

  /** What is wrong with a row, if anything. */
  const rowProblem = (itemId: string) => {
    const row = typed[itemId] ?? EMPTY;
    const price = parseMoney(row.price);
    const low = kind === "observed" ? parseMoney(row.low) : null;
    const high = kind === "observed" ? parseMoney(row.high) : null;
    if (price === "invalid" || low === "invalid" || high === "invalid")
      return "Use a number above 0 with at most 2 decimals.";
    if (price === null) return row.low || row.high ? "Enter the price too." : null;
    if (low !== null && low > price) return "The low price is above the price.";
    if (high !== null && high < price) return "The high price is below the price.";
    return null;
  };
  const filled = rows.filter((item) => (typed[item.id]?.price ?? "").trim() !== "");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setNotice("");
    if (!place) return setError("Choose a place.");
    if (sourceName.trim().length < 2) return setError("Name the source of these prices.");
    if (sourceUrl.trim() && !isHttps(sourceUrl))
      return setError("The source link must start with https://.");
    const problem = rows.find((item) => rowProblem(item.id));
    if (problem) {
      setBadRow(problem.id);
      return setError(`${problem.name}: ${rowProblem(problem.id)}`);
    }
    if (filled.length === 0) return setError("Enter at least one price.");
    const batch = filled.map((item) => {
      const row = typed[item.id]!;
      const value = (text: string) =>
        kind === "observed" ? (parseMoney(text) as number | null) : null;
      return {
        item_id: item.id,
        price: parseMoney(row.price) as number,
        price_low: value(row.low),
        price_high: value(row.high),
      };
    });
    save.mutate(
      {
        location_id: place.id,
        observed_on: date,
        kind,
        source_name: sourceName.trim(),
        source_url: sourceUrl.trim() || null,
        rows: batch,
      },
      {
        onSuccess: (result) => {
          const parts = [
            result.created && `${result.created} new`,
            result.corrected && `${result.corrected} corrected`,
            result.unchanged && `${result.unchanged} unchanged`,
          ].filter(Boolean);
          setNotice(`Saved for ${place.name} on ${date}: ${parts.join(", ")}.`);
          setTyped({});
        },
        onError: (failure) => {
          // "rows.2.price: …" points at a row: highlight it and name the item.
          const match = /^rows\.(\d+)/.exec(failure.message);
          const item = match ? filled[Number(match[1])] : undefined;
          setBadRow(item?.id ?? null);
          setError(
            item
              ? `${item.name}: ${failure.message.replace(/^rows\.\d+(\.\w+)?:\s*/, "")}`
              : failure.message,
          );
        },
      },
    );
  };

  const loadError = items.error ?? locations.error ?? last.error;

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <Notice>{notice}</Notice>
      {loadError && <FormAlert message={`Could not load: ${loadError.message}`} />}

      <section className="rounded-xl border border-t-border bg-t-surface p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Place">
            {(id) => (
              <select
                id={id}
                value={locationId}
                onChange={(e) => changePlace(e.target.value)}
                className={inputClass}
              >
                {activeLocations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Group">
            {(id) => (
              <select
                id={id}
                value={group}
                onChange={(e) => {
                  setGroup(e.target.value as PriceGroup);
                  setFilter("");
                  setSourceTouched(false);
                  setError("");
                  setBadRow(null);
                }}
                className={inputClass}
              >
                {groups.map((value) => (
                  <option key={value} value={value}>
                    {GROUP_LABELS[value]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Price date" hint="For official prices: the day they took effect.">
            {(id, hint) => (
              <input
                id={id}
                type="date"
                aria-describedby={hint}
                max={addisToday()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Type">
            {(id) => (
              <select
                id={id}
                value={kind}
                onChange={(e) => setKind(e.target.value as PriceKind)}
                className={inputClass}
              >
                {officialAllowed && <option value="official">Official (set by government)</option>}
                <option value="observed">Observed (market or survey average)</option>
              </select>
            )}
          </Field>
          <Field
            label="Source"
            className="sm:col-span-2"
            hint="Shown under every price, e.g. Ministry of Trade and Regional Integration."
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                maxLength={120}
                value={sourceName}
                onChange={(e) => {
                  setSourceName(e.target.value);
                  setSourceTouched(true);
                }}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Source link (optional)" className="sm:col-span-2" hint="https:// only.">
            {(id, hint) => (
              <input
                id={id}
                type="url"
                aria-describedby={hint}
                maxLength={500}
                placeholder="https://"
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  setSourceTouched(true);
                }}
                className={inputClass}
              />
            )}
          </Field>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-t-border bg-t-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-t-border px-4 py-3">
          <h2 className="text-sm font-semibold text-t-ink">
            {GROUP_LABELS[group]} prices{place ? ` · ${place.name}` : ""}
          </h2>
          <div className="flex flex-wrap items-center gap-1">
            {rows.length > 8 && (
              <label className="relative">
                <span className="sr-only">Find an item</span>
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
                  aria-hidden
                />
                <input
                  type="search"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Find an item"
                  className={cn(inputClass, "h-9 w-44 pl-8")}
                />
              </label>
            )}
            <button
              type="button"
              onClick={copyLast}
              disabled={lastByItem.size === 0}
              className={btnGhost}
            >
              <Copy className="h-4 w-4" aria-hidden /> Copy last prices
            </button>
            <button type="button" onClick={() => setTyped({})} className={btnGhost}>
              <Eraser className="h-4 w-4" aria-hidden /> Clear
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-t-bg/60 text-left text-xs text-t-ink/75">
              <tr>
                <th scope="col" className="px-4 py-2 !text-t-ink/75 font-medium">
                  Item
                </th>
                <th scope="col" className="px-4 py-2 !text-t-ink/75 font-medium">
                  Last price here
                </th>
                <th scope="col" className="px-4 py-2 !text-t-ink/75 text-right font-medium">
                  New price (ETB)
                </th>
                {kind === "observed" && (
                  <>
                    <th scope="col" className="px-4 py-2 !text-t-ink/75 text-right font-medium">
                      Low
                    </th>
                    <th scope="col" className="px-4 py-2 !text-t-ink/75 text-right font-medium">
                      High
                    </th>
                  </>
                )}
                <th scope="col" className="px-4 py-2 !text-t-ink/75 font-medium">
                  Change
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((item) => {
                const previous = lastByItem.get(item.id);
                const row = typed[item.id] ?? EMPTY;
                const price = parseMoney(row.price);
                const change = percentChange(
                  previous?.price,
                  typeof price === "number" ? price : null,
                );
                const big = change !== null && Math.abs(change) > BIG_CHANGE;
                const problem = rowProblem(item.id);
                const sameDay = previous?.observed_on === date;
                return (
                  <tr
                    key={item.id}
                    className={cn(
                      "border-t border-t-border",
                      (badRow === item.id || problem) && "bg-red-500/5",
                    )}
                  >
                    <td className="px-4 py-2 font-medium text-t-ink">
                      {item.name}
                      <span className="block text-xs font-normal text-t-muted">
                        per {UNIT_LABELS[item.unit]}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-t-muted">
                      {previous ? (
                        <>
                          <span className="tabular-nums text-t-ink">{etb(previous.price)}</span>
                          <span className="block text-xs">
                            {previous.observed_on}
                            {sameDay && " · saving corrects it"}
                          </span>
                        </>
                      ) : (
                        "None yet"
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <input
                        aria-label={`New price for ${item.name}, ETB per ${UNIT_LABELS[item.unit]}`}
                        aria-invalid={Boolean(problem) || badRow === item.id}
                        inputMode="decimal"
                        value={row.price}
                        onChange={(e) => type(item.id, "price", e.target.value)}
                        className={cn(cellInput, "ml-auto")}
                      />
                    </td>
                    {kind === "observed" && (
                      <>
                        <td className="px-4 py-2 text-right">
                          <input
                            aria-label={`Lowest price seen for ${item.name}`}
                            inputMode="decimal"
                            value={row.low}
                            onChange={(e) => type(item.id, "low", e.target.value)}
                            className={cn(cellInput, "ml-auto w-24")}
                          />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <input
                            aria-label={`Highest price seen for ${item.name}`}
                            inputMode="decimal"
                            value={row.high}
                            onChange={(e) => type(item.id, "high", e.target.value)}
                            className={cn(cellInput, "ml-auto w-24")}
                          />
                        </td>
                      </>
                    )}
                    <td className="px-4 py-2 text-xs">
                      {problem ? (
                        <span className="font-medium text-red-700">{problem}</span>
                      ) : change === null ? (
                        <span className="text-t-muted">—</span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 tabular-nums",
                            big ? "font-semibold text-amber-700" : "text-t-muted",
                          )}
                        >
                          {big && <AlertTriangle className="h-3.5 w-3.5" aria-hidden />}
                          {change > 0 ? "+" : ""}
                          {change.toFixed(1)}%{big && " · check this"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-t-muted">
                    {items.isPending
                      ? "Loading items…"
                      : rows.length > 0
                        ? `No item matches “${filter.trim()}”.`
                        : "No active items in this group."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-t-border px-4 py-3">
          <p className="text-xs text-t-muted">
            {filled.length} of {rows.length} prices entered. Empty rows are skipped.
            {visibleRows.length < rows.length &&
              ` Showing ${visibleRows.length} of ${rows.length} items; prices typed in hidden rows are saved too.`}
          </p>
          <button
            type="submit"
            disabled={save.isPending}
            className={cn(btnPrimary, "h-9 px-4 text-sm")}
          >
            {save.isPending && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
            Save prices
          </button>
        </div>
      </section>
      {error && <FormAlert message={error} />}
    </form>
  );
}
