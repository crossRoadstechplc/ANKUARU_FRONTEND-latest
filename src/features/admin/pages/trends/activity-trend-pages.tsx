import { BarChart3, FileBarChart, PieChart, Table2 } from "lucide-react";
import { useMemo, useState } from "react";

import {
  ChartCard,
  DemoBadge,
  formatDay,
  formatNumber,
  KpiTile,
  SeriesBarChart,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { inputClass, PeriodPicker } from "@/features/admin/components/demo-ui";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import {
  inPeriod,
  productBreakdown,
  useDemo,
  weeklyPosts,
  type PeriodDays,
} from "@/features/admin/demo/demo-insights";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";

/** Commodity and product filters shared by the activity trends. */
function useScopedOffers() {
  const { offers, products } = useDemo();
  const [category, setCategory] = useState("all");
  const [productId, setProductId] = useState("all");
  const [days, setDays] = useState<PeriodDays>(90);
  const scoped = offers.filter(
    (offer) =>
      (category === "all" || offer.categoryId === category) &&
      (productId === "all" || offer.productId === productId),
  );
  const filters = (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <select
        aria-label="Commodity"
        value={category}
        onChange={(event) => {
          setCategory(event.target.value);
          setProductId("all");
        }}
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
        aria-label="Product"
        value={productId}
        disabled={category === "all"}
        onChange={(event) => setProductId(event.target.value)}
        className={`${inputClass} w-auto`}
      >
        <option value="all">All products</option>
        {products
          .filter((product) => product.categoryId === category)
          .map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
      </select>
    </div>
  );
  return { scoped, products, category, days, setDays, filters };
}

const VIEW_SERIES = [{ key: "views", label: "Offer views", color: VIZ[0] }];

/** How often offers are viewed, week by week, and which products draw attention. */
export function ViewTrendPage() {
  const { scoped, products, category, days, setDays, filters } = useScopedOffers();
  const weekly = useMemo(() => weeklyPosts(scoped, days), [scoped, days]);
  const top = useMemo(
    () =>
      productBreakdown(
        products.filter((product) => category === "all" || product.categoryId === category),
        scoped,
        days,
      )
        .filter((row) => row.posts > 0)
        .sort((a, b) => b.views - a.views)
        .slice(0, 8),
    [products, scoped, category, days],
  );
  const total = weekly.reduce((sum, week) => sum + week.views, 0);
  const posts = scoped.filter((offer) => inPeriod(offer.createdAt, days)).length;

  return (
    <>
      <AdminPageHeader
        title="View Trend"
        description="How often traders look at offers and inquiries."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge />
            <PeriodPicker value={days} onChange={setDays} />
          </div>
        }
      />
      {filters}
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiTile label="Views" value={total} />
        <KpiTile label="Posts viewed" value={posts} />
        <KpiTile label="Views per post" value={posts ? Math.round(total / posts) : 0} />
      </section>
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <ChartCard
          title="Views per week"
          description="Views of posts made that week"
          rows={weekly}
          columns={[
            { label: "Week of", value: (row) => formatDay(row.week) },
            { label: "Views", value: (row) => formatNumber(row.views), align: "right" },
          ]}
        >
          <TimeLineChart data={weekly} x="week" series={VIEW_SERIES} />
        </ChartCard>
        <section className="rounded-xl border border-t-border bg-t-surface">
          <h2 className="px-5 pt-4 text-sm font-semibold text-t-ink">Most viewed products</h2>
          <ol className="space-y-2 p-5 pt-3">
            {top.map((row) => (
              <li key={row.product.id} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span>{row.product.name}</span>
                  <span className="tabular-nums text-t-muted">{formatNumber(row.views)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-t-bg" aria-hidden>
                  <div
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${(row.views / (top[0]?.views || 1)) * 100}%`,
                      background: VIZ[0],
                    }}
                  />
                </div>
              </li>
            ))}
            {top.length === 0 && <li className="text-sm text-t-muted">No views in this period.</li>}
          </ol>
        </section>
      </div>
    </>
  );
}

const POST_SERIES = [
  { key: "offers", label: "Offers (sell)", color: VIZ[0] },
  { key: "inquiries", label: "Inquiries (buy)", color: VIZ[1] },
];

/** Offers and inquiries posted per week, for a commodity or product. */
export function PostTrendPage() {
  const { scoped, days, setDays, filters } = useScopedOffers();
  const weekly = useMemo(() => weeklyPosts(scoped, days), [scoped, days]);
  const offers = weekly.reduce((sum, week) => sum + week.offers, 0);
  const inquiries = weekly.reduce((sum, week) => sum + week.inquiries, 0);

  return (
    <>
      <AdminPageHeader
        title="Post Trend"
        description="How many offers and inquiries traders post, week by week."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DemoBadge />
            <PeriodPicker value={days} onChange={setDays} />
          </div>
        }
      />
      {filters}
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiTile label="Sell offers posted" value={offers} />
        <KpiTile label="Buy requests posted" value={inquiries} />
        <KpiTile
          label="Offers per inquiry"
          value={inquiries ? (offers / inquiries).toFixed(1) : "—"}
          hint="Above 1: more selling than buying interest"
        />
      </section>
      <ChartCard
        title="Posts per week"
        series={POST_SERIES}
        rows={weekly}
        columns={[
          { label: "Week of", value: (row) => formatDay(row.week) },
          { label: "Sell offers", value: (row) => row.offers, align: "right" },
          { label: "Buy requests", value: (row) => row.inquiries, align: "right" },
        ]}
      >
        <SeriesBarChart
          data={weekly}
          x="week"
          series={POST_SERIES}
          xFormat={formatDay}
          height={300}
        />
      </ChartCard>
    </>
  );
}

const PLANNED_REPORTS = [
  {
    icon: BarChart3,
    title: "Market overview",
    detail: "Volumes, prices and activity by commodity, refreshed daily.",
  },
  {
    icon: FileBarChart,
    title: "Export performance",
    detail: "Coffee and sesame export offers against ECX reference prices.",
  },
  {
    icon: PieChart,
    title: "Trader engagement",
    detail: "Sign-ups, verification and repeat posting by region and role.",
  },
  {
    icon: Table2,
    title: "Price monitoring",
    detail: "Offers far from market prices, for compliance follow-up.",
  },
];

/** Placeholder for the Power BI reports planned for this console. */
export function PowerBiPage() {
  return (
    <>
      <AdminPageHeader
        title="Power BI Reports"
        description="Interactive Power BI reports will appear here once the workspace is connected."
        actions={<DemoBadge />}
      />
      <div className="mb-6 rounded-xl border border-dashed border-t-border bg-t-surface p-6 text-sm text-t-muted">
        <p className="font-semibold text-t-ink">Not connected yet</p>
        <p className="mt-1 max-w-2xl">
          When the Power BI workspace is set up, each report below opens here as an embedded,
          interactive view. Until then, use Analytics and the trend pages for the same figures.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {PLANNED_REPORTS.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="rounded-xl border border-t-border bg-t-surface p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-t-primary/10 text-t-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-semibold text-t-ink">{title}</h2>
                <p className="mt-1 text-sm text-t-muted">{detail}</p>
                <p className="mt-3 inline-flex rounded-full bg-t-bg px-2.5 py-1 text-xs font-medium text-t-muted">
                  Planned
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
