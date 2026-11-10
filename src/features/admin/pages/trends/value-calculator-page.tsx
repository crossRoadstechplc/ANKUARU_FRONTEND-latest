import { useMemo, useState } from "react";

import { DemoBadge, formatMoney, formatNumber } from "@/features/admin/components/charts/charts";
import { Field, inputClass } from "@/features/admin/components/demo-ui";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import {
  categoryName,
  inPeriod,
  latestPrice,
  toEtb,
  useDemo,
} from "@/features/admin/demo/demo-insights";
import { cn } from "@/shared/lib/utils";

const USD_RATE = 125;
type Basis = "market" | "offers" | "custom";

/**
 * Estimates what a quantity of a product is worth: from the latest market
 * price, from what current offers ask, or from a price the admin enters.
 */
export function ValueCalculatorPage() {
  const { products, prices, offers } = useDemo();
  const active = products.filter((product) => product.active);
  const [productId, setProductId] = useState(active[0]?.id ?? "");
  const [quantity, setQuantity] = useState("100");
  const [basis, setBasis] = useState<Basis>("market");
  const [custom, setCustom] = useState("");
  const [currency, setCurrency] = useState<"ETB" | "USD">("ETB");
  const [premium, setPremium] = useState("0");
  const product = products.find((item) => item.id === productId);

  const reference = useMemo(() => {
    const market = product ? latestPrice(prices, product.id, 90).price : null;
    const asks = offers
      .filter(
        (offer) =>
          offer.productId === productId &&
          offer.intent === "sell" &&
          offer.price !== null &&
          inPeriod(offer.createdAt, 90),
      )
      .map((offer) => toEtb(offer.price!, offer.currency))
      .sort((a, b) => a - b);
    const median = asks.length ? asks[Math.floor(asks.length / 2)]! : null;
    return { market, median, low: asks[0] ?? null, high: asks.at(-1) ?? null, count: asks.length };
  }, [product, prices, offers, productId]);

  const amount = Number(quantity);
  const unitEtb =
    basis === "market"
      ? reference.market
      : basis === "offers"
        ? reference.median
        : Number(custom) || null;
  const adjusted = unitEtb === null ? null : unitEtb * (1 + (Number(premium) || 0) / 100);
  const total = adjusted !== null && amount > 0 ? adjusted * amount : null;
  const show = (etb: number) =>
    currency === "USD" ? formatMoney(etb / USD_RATE, "USD") : formatMoney(etb);

  return (
    <>
      <AdminPageHeader
        title="Product Value Calculator"
        description="Estimate what a lot is worth from market prices or what similar offers ask."
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title="Lot">
          <div className="space-y-4">
            <Field label="Product">
              {(id) => (
                <select
                  id={id}
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className={inputClass}
                >
                  {active.map((item) => (
                    <option key={item.id} value={item.id}>
                      {categoryName(item.categoryId)}: {item.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field
              label={`Quantity (${product?.unit ?? "units"})`}
              error={quantity && !(amount > 0) ? "Enter a quantity above 0." : undefined}
            >
              {(id, hint) => (
                <input
                  id={id}
                  aria-describedby={hint}
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-t-ink">Price basis</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["market", "Market price", reference.market],
                    ["offers", "Median offer", reference.median],
                    ["custom", "My price", null],
                  ] as const
                ).map(([value, label, figure]) => (
                  <label
                    key={value}
                    className={cn(
                      "cursor-pointer rounded-lg border p-3 text-sm",
                      basis === value ? "border-t-primary bg-t-primary/5" : "border-t-border",
                    )}
                  >
                    <input
                      type="radio"
                      name="basis"
                      value={value}
                      checked={basis === value}
                      onChange={() => setBasis(value)}
                      className="sr-only"
                    />
                    <span className="block font-medium text-t-ink">{label}</span>
                    <span className="block text-xs text-t-muted">
                      {value === "custom"
                        ? "Enter below"
                        : figure === null
                          ? "Not available"
                          : `${show(figure)} / ${product?.unit}`}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {basis === "custom" && (
              <Field label={`Price per ${product?.unit ?? "unit"} (ETB)`}>
                {(id) => (
                  <input
                    id={id}
                    inputMode="decimal"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    className={inputClass}
                  />
                )}
              </Field>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Premium or discount (%)"
                hint="e.g. 5 for a quality premium, -10 for a discount"
              >
                {(id, hint) => (
                  <input
                    id={id}
                    aria-describedby={hint}
                    inputMode="decimal"
                    value={premium}
                    onChange={(e) => setPremium(e.target.value)}
                    className={inputClass}
                  />
                )}
              </Field>
              <Field label="Show in">
                {(id) => (
                  <select
                    id={id}
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "ETB" | "USD")}
                    className={inputClass}
                  >
                    <option value="ETB">ETB</option>
                    <option value="USD">USD (at {USD_RATE})</option>
                  </select>
                )}
              </Field>
            </div>
          </div>
        </AdminCard>
        <AdminCard title="Estimated value">
          <p className="text-xs text-t-muted">
            Total for {amount > 0 ? `${formatNumber(amount)} ${product?.unit}` : "this lot"}
          </p>
          <p
            className="mt-1 font-display text-4xl font-semibold tabular-nums text-t-ink"
            aria-live="polite"
          >
            {total === null ? "—" : show(total)}
          </p>
          {adjusted !== null && (
            <p className="mt-1 text-sm text-t-muted">
              {show(adjusted)} per {product?.unit}
            </p>
          )}
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {(
              [
                ["Latest market price", reference.market],
                ["Median offer (90 days)", reference.median],
                ["Lowest offer", reference.low],
                ["Highest offer", reference.high],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-lg bg-t-bg p-3">
                <dt className="text-xs text-t-muted">{label}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {value === null ? "—" : show(value)}
                </dd>
              </div>
            ))}
          </dl>
          {total !== null && reference.low !== null && reference.high !== null && amount > 0 && (
            <p className="mt-4 text-sm text-t-muted">
              At offer prices the lot would range from{" "}
              <span className="font-semibold text-t-ink">{show(reference.low * amount)}</span> to{" "}
              <span className="font-semibold text-t-ink">{show(reference.high * amount)}</span>,
              based on {reference.count} {reference.count === 1 ? "offer" : "offers"}.
            </p>
          )}
        </AdminCard>
      </div>
    </>
  );
}
