import { createColumnHelper } from "@tanstack/react-table";
import { LineChart, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import type { MarketPrice } from "@/features/admin/api/catalog.api";
import {
  ChartCard,
  formatDay,
  formatMoney,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import {
  FormDialog,
  FormDialogActions,
  NewButton,
} from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import {
  AvatarCell,
  Chip,
  IconAction,
  RowActions,
  RowMenu,
} from "@/features/admin/components/tables/table-cells";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import { usePrices, useStaffCatalog, type StaffProduct } from "@/features/admin/hooks/use-catalog";
import { MARKETS } from "@/features/admin/lib/places";
import { FormAlert } from "@/features/auth/components/form-alert";
import { cn } from "@/shared/lib/utils";

type Currency = MarketPrice["currency"];
type LatestRow = {
  product: StaffProduct;
  price: number | null;
  currency: Currency | null;
  date: string | null;
  /** Percent change over 90 days, compared in the latest entry's currency. */
  change: number | null;
};
const column = createColumnHelper<LatestRow>();
const DAY = 86_400_000;
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";

/** The latest price of one product and its 90-day change, in one currency. */
function latestOf(product: StaffProduct, prices: MarketPrice[]): LatestRow {
  const mine = prices.filter((item) => item.product_id === product.id); // newest first
  const latest = mine[0];
  if (!latest) return { product, price: null, currency: null, date: null, change: null };
  const since = new Date(Date.now() - 90 * DAY).toISOString().slice(0, 10);
  const window = mine.filter((item) => item.currency === latest.currency && item.date >= since);
  const oldest = window.at(-1);
  const change =
    oldest && oldest.id !== latest.id && oldest.price > 0
      ? Math.round(((latest.price - oldest.price) / oldest.price) * 1000) / 10
      : null;
  return { product, price: latest.price, currency: latest.currency, date: latest.date, change };
}

const today = () => new Date().toISOString().slice(0, 10);

/** Reference market prices per product: record new ones and see the history. */
export function ProductPricesPage() {
  const catalog = useStaffCatalog();
  const { prices, create, remove, ...list } = usePrices();
  const active = catalog.products.filter((product) => product.active);
  const [chosenId, setChosenId] = useState("");
  const productId = chosenId || active[0]?.id || "";
  const setProductId = setChosenId;
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<Currency>("ETB");
  const [market, setMarket] = useState(MARKETS[0]!);
  const [date, setDate] = useState(today());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [commodity, setCommodity] = useState("all");
  const [tab, setTab] = useState<"all" | "priced" | "missing">("all");
  const product = catalog.products.find((item) => item.id === productId);

  // Oldest first, for the chart; the table view lists them newest first.
  const history = useMemo(
    () =>
      prices
        .filter((item) => item.product_id === productId)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [prices, productId],
  );
  // Plot one currency (the latest entry's) rather than convert at a guessed rate.
  const chartCurrency = history.at(-1)?.currency ?? "ETB";
  const series = history
    .filter((item) => item.currency === chartCurrency)
    .map((item) => ({ date: item.date, price: item.price }));
  const otherCurrency = history.some((item) => item.currency !== chartCurrency);
  const overview = useMemo(() => active.map((item) => latestOf(item, prices)), [active, prices]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(price);
    if (!product) return setError("Choose a product.");
    if (!(amount > 0)) return setError("Enter a price above 0.");
    if (date > today()) return setError("The date cannot be in the future.");
    create.mutate(
      { product_id: product.id, price: amount, currency, market, date },
      {
        onSuccess: () => {
          setPrice("");
          setError("");
          setFormOpen(false);
          setNotice(
            `${formatMoney(amount, currency)} per ${product.unit} recorded for ${product.name}.`,
          );
        },
        onError: (failure) => setError(errorText(failure)),
      },
    );
  };

  const rows = overview.filter(
    (row) => commodity === "all" || row.product.category_id === commodity,
  );
  const priced = rows.filter((row) => row.price !== null);

  const columns = [
    column.accessor((row) => row.product.name, {
      id: "product",
      header: "Product",
      enableHiding: false,
      cell: ({ row: { original: row } }) => (
        <button
          type="button"
          onClick={() => setProductId(row.product.id)}
          aria-pressed={row.product.id === productId}
          className="text-left hover:[&_p:first-child]:text-t-primary"
        >
          <AvatarCell name={row.product.name} sub={row.product.name_am ?? undefined} subLang="am" />
        </button>
      ),
    }),
    column.accessor((row) => row.product.category_name, {
      id: "commodity",
      header: "Commodity",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    column.accessor((row) => row.product.unit, { id: "unit", header: "Trading unit" }),
    column.accessor("price", {
      header: "Latest price",
      meta: { align: "right" },
      sortUndefined: "last",
      cell: ({ row: { original: row } }) =>
        row.price === null ? (
          <span className="text-t-muted">No price yet</span>
        ) : (
          <span className="font-semibold">{formatMoney(row.price, row.currency ?? "ETB")}</span>
        ),
    }),
    column.accessor("date", {
      header: "As of",
      sortUndefined: "last",
      meta: { className: "whitespace-nowrap" },
      cell: (info) => (info.getValue<string | null>() ? formatDay(info.getValue<string>()) : "—"),
    }),
    column.accessor("change", {
      header: "90-day change",
      meta: { align: "right" },
      cell: ({ row: { original: row } }) =>
        row.change === null ? (
          <span className="text-t-muted">—</span>
        ) : (
          <span
            className={cn(
              "inline-flex items-center gap-1 font-medium",
              row.change > 0 && "text-t-success",
              row.change < 0 && "text-red-700",
            )}
          >
            {row.change > 0 ? (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden />
            ) : row.change < 0 ? (
              <TrendingDown className="h-3.5 w-3.5" aria-hidden />
            ) : null}
            {row.change > 0 ? "+" : ""}
            {row.change}%
          </span>
        ),
    }),
    column.display({
      id: "actions",
      header: "",
      enableHiding: false,
      meta: { label: "Actions" },
      cell: ({ row: { original: row } }) => (
        <RowActions>
          <IconAction
            label={`Record a price for ${row.product.name}`}
            title="Record a price"
            icon={Plus}
            onClick={() => {
              setProductId(row.product.id);
              setPrice("");
              setError("");
              setDate(today());
              setFormOpen(true);
            }}
          />
          <IconAction
            label={`Show price history for ${row.product.name}`}
            title="Price history"
            icon={LineChart}
            onClick={() => setProductId(row.product.id)}
          />
          <RowMenu
            label={`More actions for ${row.product.name}`}
            items={[
              {
                label: "Record a price",
                icon: Plus,
                onSelect: () => {
                  setProductId(row.product.id);
                  setPrice("");
                  setError("");
                  setDate(today());
                  setFormOpen(true);
                },
              },
              {
                label: "Show price history",
                icon: LineChart,
                onSelect: () => setProductId(row.product.id),
              },
            ]}
          />
        </RowActions>
      ),
    }),
  ];

  return (
    <>
      <AdminPageHeader
        count={catalog.data ? active.length : undefined}
        title="Product prices"
        description="Reference market prices per product. Analytics, trends and the value calculator use them."
        actions={
          <NewButton
            label="Record price"
            onClick={() => {
              setPrice("");
              setError("");
              setDate(today());
              setFormOpen(true);
            }}
          />
        }
      />
      <Notice>{notice}</Notice>
      {(list.isError || actionError) && (
        <div className="mb-4">
          <FormAlert
            message={
              list.isError ? `Prices could not be loaded: ${errorText(list.error)}` : actionError
            }
          />
        </div>
      )}
      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Record a price"
        description="A reference price for one product on one market and day."
      >
        <form noValidate onSubmit={submit} className="space-y-4">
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
                    {item.category_name}: {item.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div className="grid grid-cols-[1fr_7rem] gap-2">
            <Field label={`Price per ${product?.unit ?? "unit"}`} error={error}>
              {(id, hint) => (
                <input
                  id={id}
                  aria-describedby={hint}
                  inputMode="decimal"
                  value={price}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    setError("");
                  }}
                  className={inputClass}
                />
              )}
            </Field>
            <Field label="Currency">
              {(id) => (
                <select
                  id={id}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as Currency)}
                  className={inputClass}
                >
                  <option>ETB</option>
                  <option>USD</option>
                </select>
              )}
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Market">
              {(id) => (
                <select
                  id={id}
                  value={market}
                  onChange={(e) => setMarket(e.target.value)}
                  className={inputClass}
                >
                  {MARKETS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Date">
              {(id) => (
                <input
                  id={id}
                  type="date"
                  max={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
          </div>
          <FormDialogActions
            submitLabel={create.isPending ? "Saving…" : "Save price"}
            onCancel={() => setFormOpen(false)}
          />
        </form>
      </FormDialog>
      <AdminDataTable
        ariaLabel="Latest prices"
        columns={columns}
        data={
          tab === "priced"
            ? priced
            : tab === "missing"
              ? rows.filter((row) => row.price === null)
              : rows
        }
        getRowId={(row) => row.product.id}
        loading={list.isPending || catalog.isPending}
        onRefresh={() => void list.refetch()}
        onExport={(items) =>
          downloadCsv(
            "reference-prices",
            [
              "Product",
              "Commodity",
              "Unit",
              "Latest price",
              "Currency",
              "As of",
              "90-day change %",
            ],
            items.map((row) => [
              row.product.name,
              row.product.category_name,
              row.product.unit,
              row.price ?? "",
              row.currency ?? "",
              row.date ?? "",
              row.change ?? "",
            ]),
          )
        }
        initialSorting={[{ id: "commodity", desc: false }]}
        minWidth="880px"
        search={{
          placeholder: "Search products…",
          text: (row) =>
            `${row.product.name} ${row.product.name_am ?? ""} ${row.product.category_name}`,
        }}
        filters={
          <select
            aria-label="Commodity"
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className={toolbarSelectClass}
          >
            <option value="all">All commodities</option>
            {catalog.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        }
        tabs={undefined}
        columnMenu
        itemNoun="products"
        pageSize={8}
        rowClassName={(row) => row.product.id === productId && "bg-t-soft/60"}
        emptyMessage="No active products here."
      />
      <p className="mt-2 text-xs text-t-muted">Choose a product to see its price history below.</p>
      <div className="mt-6">
        <ChartCard
          title={product ? `${product.name} price history` : "Price history"}
          description={
            history.length
              ? `${chartCurrency} per ${product?.unit ?? "unit"}${otherCurrency ? "; entries in other currencies are in the table view" : ""}`
              : "No prices recorded for this product yet"
          }
          series={[{ key: "price", label: "Market price", color: VIZ[0] }]}
          rows={[...history].reverse()}
          columns={[
            { label: "Date", value: (row) => formatDay(row.date) },
            { label: "Market", value: (row) => row.market },
            {
              label: "Price",
              value: (row) => formatMoney(row.price, row.currency),
              align: "right",
            },
            {
              label: "",
              value: (row) => (
                <button
                  type="button"
                  aria-label={`Delete price of ${formatDay(row.date)}`}
                  disabled={remove.isPending}
                  onClick={() => {
                    setActionError("");
                    remove.mutate(row.id, {
                      onSuccess: () => setNotice("Price entry deleted."),
                      onError: (failure) => setActionError(errorText(failure)),
                    });
                  }}
                  className="text-t-muted hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              ),
              align: "right",
            },
          ]}
        >
          <TimeLineChart
            data={series}
            x="date"
            series={[{ key: "price", label: "Market price", color: VIZ[0] }]}
            format={(value) => formatMoney(value, chartCurrency)}
          />
        </ChartCard>
      </div>
    </>
  );
}
