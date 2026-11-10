import { useMemo, useState } from "react";

import {
  DemoBadge,
  formatDay,
  formatMoney,
  formatNumber,
} from "@/features/admin/components/charts/charts";
import { inputClass, IntentPill } from "@/features/admin/components/demo-ui";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { categoryName, latestPrice, toEtb, useDemo } from "@/features/admin/demo/demo-insights";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { cn } from "@/shared/lib/utils";

type Sort = "newest" | "above" | "below";

/** Live priced offers and inquiries against the latest market price. */
export function TrendOffersPage() {
  const { offers, products, prices } = useDemo();
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");

  const rows = useMemo(() => {
    const market = new Map(
      products.map((product) => [product.id, latestPrice(prices, product.id, 90).price]),
    );
    const list = offers
      .filter((offer) => offer.status === "Active" && offer.price !== null)
      .filter((offer) => category === "all" || offer.categoryId === category)
      .map((offer) => {
        const reference = market.get(offer.productId) ?? null;
        const ask = toEtb(offer.price!, offer.currency);
        return {
          offer,
          product: products.find((product) => product.id === offer.productId),
          reference,
          difference: reference ? Math.round(((ask - reference) / reference) * 100) : null,
        };
      });
    if (sort === "above")
      list.sort((a, b) => (b.difference ?? -Infinity) - (a.difference ?? -Infinity));
    if (sort === "below")
      list.sort((a, b) => (a.difference ?? Infinity) - (b.difference ?? Infinity));
    return list;
  }, [offers, products, prices, category, sort]);

  return (
    <>
      <AdminPageHeader
        title="List of Offers"
        description="Live, priced offers and inquiries compared with the market price."
        actions={<DemoBadge />}
      />
      <section className="rounded-xl border border-t-border bg-t-surface">
        <div className="flex flex-wrap items-center gap-3 border-b border-t-border p-4">
          <select
            aria-label="Commodity"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${inputClass} w-auto`}
          >
            <option value="all">All commodities</option>
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className={`${inputClass} w-auto`}
          >
            <option value="newest">Newest first</option>
            <option value="above">Furthest above market</option>
            <option value="below">Furthest below market</option>
          </select>
          <span className="ml-auto text-xs text-t-muted">
            {formatNumber(rows.length)} live priced posts
          </span>
        </div>
        <div className="overflow-x-auto p-4">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-t-muted">
                <th className="pb-2 font-medium">Post</th>
                <th className="pb-2 font-medium">Product</th>
                <th className="pb-2 text-right font-medium">Asking</th>
                <th className="pb-2 text-right font-medium">Market</th>
                <th className="pb-2 text-right font-medium">Difference</th>
                <th className="pb-2 text-right font-medium">Posted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-t-border">
              {rows.slice(0, 100).map(({ offer, product, reference, difference }) => (
                <tr key={offer.id}>
                  <td className="py-2">
                    <span className="font-medium text-t-ink">{offer.reference}</span>{" "}
                    <IntentPill intent={offer.intent} />
                    <span className="block text-xs text-t-muted">{offer.trader}</span>
                  </td>
                  <td className="py-2">
                    {product?.name ?? offer.productId}
                    <span className="block text-xs text-t-muted">
                      {categoryName(offer.categoryId)}
                    </span>
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {formatMoney(offer.price!, offer.currency)}
                    <span className="block text-xs text-t-muted">per {offer.unit}</span>
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {reference === null ? "—" : formatMoney(reference)}
                  </td>
                  <td
                    className={cn(
                      "py-2 text-right font-semibold tabular-nums",
                      difference !== null && Math.abs(difference) >= 15 && "text-red-700",
                    )}
                    title={
                      difference !== null && Math.abs(difference) >= 15
                        ? "More than 15% from market"
                        : undefined
                    }
                  >
                    {difference === null ? "—" : `${difference > 0 ? "+" : ""}${difference}%`}
                  </td>
                  <td className="py-2 text-right text-xs text-t-muted">
                    {formatDay(offer.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 100 && (
            <p className="pt-3 text-center text-xs text-t-muted">Showing the first 100.</p>
          )}
          {rows.length === 0 && (
            <p className="py-8 text-center text-sm text-t-muted">No live priced posts.</p>
          )}
        </div>
      </section>
    </>
  );
}
