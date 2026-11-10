import { X } from "lucide-react";
import { useMemo, useState } from "react";

import {
  ChartCard,
  DemoBadge,
  formatDay,
  formatMoney,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { inputClass, PeriodPicker } from "@/features/admin/components/demo-ui";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import {
  categoryName,
  priceSeries,
  useDemo,
  type PeriodDays,
} from "@/features/admin/demo/demo-insights";

const MAX = 3;

/** Market prices over time for up to three products, as prices or indexed to 100. */
export function ValueTrendPage() {
  const { products, prices } = useDemo();
  const active = products.filter((product) => product.active);
  const [picked, setPicked] = useState<string[]>(() =>
    active.slice(0, 2).map((product) => product.id),
  );
  const [days, setDays] = useState<PeriodDays>(180);
  const [indexed, setIndexed] = useState(false);

  const series = picked.map((id, index) => ({
    key: id,
    label: products.find((product) => product.id === id)?.name ?? id,
    color: VIZ[index]!,
  }));

  const data = useMemo(() => {
    const byDate = new Map<string, Record<string, number | string>>();
    for (const id of picked) {
      const points = priceSeries(prices, id, days);
      const base = points[0]?.price;
      for (const point of points) {
        const row = byDate.get(point.date) ?? { date: point.date };
        row[id] = indexed && base ? Math.round((point.price / base) * 1000) / 10 : point.price;
        byDate.set(point.date, row);
      }
    }
    return [...byDate.values()].sort((a, b) => String(a["date"]).localeCompare(String(b["date"])));
  }, [picked, prices, days, indexed]);

  const format = (value: number) => (indexed ? value.toFixed(1) : formatMoney(value));

  return (
    <>
      <AdminPageHeader
        title="Value Trend"
        description="How market prices move. Compare up to three products."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge />
            <PeriodPicker value={days} onChange={setDays} />
          </div>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {picked.map((id, index) => (
          <span
            key={id}
            className="inline-flex items-center gap-1.5 rounded-full border border-t-border bg-t-surface py-1 pl-3 pr-1 text-sm"
          >
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ background: VIZ[index] }}
              aria-hidden
            />
            {products.find((product) => product.id === id)?.name}
            <button
              type="button"
              aria-label={`Remove ${products.find((product) => product.id === id)?.name}`}
              onClick={() => setPicked((current) => current.filter((item) => item !== id))}
              className="grid h-6 w-6 place-items-center rounded-full text-t-muted hover:bg-t-bg"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
        ))}
        {picked.length < MAX && (
          <select
            aria-label="Add a product"
            value=""
            onChange={(event) =>
              event.target.value && setPicked((current) => [...current, event.target.value])
            }
            className={`${inputClass} w-auto`}
          >
            <option value="">Add a product…</option>
            {active
              .filter((product) => !picked.includes(product.id))
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {categoryName(product.categoryId)}: {product.name}
                </option>
              ))}
          </select>
        )}
        <label className="ml-auto inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={indexed}
            onChange={(e) => setIndexed(e.target.checked)}
            className="h-4 w-4 accent-[var(--t-primary)]"
          />
          Indexed (start = 100)
        </label>
      </div>
      <ChartCard
        title={indexed ? "Price index" : "Market price per unit"}
        description={
          indexed
            ? "Each product's price relative to the start of the period, so different products compare fairly."
            : "ETB per each product's own unit. Use the index to compare products of very different prices."
        }
        series={series}
        rows={data}
        columns={[
          { label: "Date", value: (row) => formatDay(String(row["date"])) },
          ...series.map((entry) => ({
            label: entry.label,
            value: (row: Record<string, number | string>) =>
              typeof row[entry.key] === "number" ? format(row[entry.key] as number) : "—",
            align: "right" as const,
          })),
        ]}
      >
        <TimeLineChart data={data} x="date" series={series} format={format} height={320} />
      </ChartCard>
    </>
  );
}
