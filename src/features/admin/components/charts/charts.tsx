import { ArrowDownRight, ArrowUpRight, FlaskConical, Minus } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";

import { useCardTools } from "@/features/admin/components/page/admin-page";
import { cn } from "@/shared/lib/utils";
import { dateFormat, numberFormat } from "@/shared/i18n/translate";

/** Series colours, in fixed order; see --viz-* in styles.css. */
export const VIZ = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)"] as const;

export type Series = { key: string; label: string; color: string };

const number = numberFormat({ maximumFractionDigits: 0 });
export const formatNumber = (value: number) => number.format(value);
export const formatMoney = (value: number, currency = "ETB") =>
  `${numberFormat({ maximumFractionDigits: value < 100 ? 2 : 0 }).format(value)} ${currency}`;

const shortDate = dateFormat({
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
export const formatDay = (iso: string) =>
  shortDate.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

/** "Demo data": screens not yet connected to the API say so. */
export function DemoBadge() {
  return (
    <span
      title="Sample data saved in this browser. It will come from the API once connected."
      className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-400/10 dark:text-indigo-300"
    >
      <FlaskConical className="h-3.5 w-3.5" aria-hidden /> Demo data
    </span>
  );
}

/** A headline number with its change against the previous period. */
export function KpiTile({
  label,
  value,
  previous,
  hint,
}: {
  label: string;
  value: string | number;
  /** The same figure for the previous period, for the change arrow. */
  previous?: number | undefined;
  hint?: string;
}) {
  const current = typeof value === "number" ? value : Number.NaN;
  const change =
    previous !== undefined && Number.isFinite(current) && previous > 0
      ? Math.round(((current - previous) / previous) * 100)
      : undefined;
  const Icon =
    change === undefined || change === 0 ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="rounded-lg border border-t-border bg-t-surface px-3.5 py-2.5">
      <p className="text-xs font-medium text-t-muted">{label}</p>
      <p className="mt-0.5 font-display text-lg font-semibold tabular-nums text-t-ink">
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
      {change !== undefined ? (
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-t-muted">
          <Icon
            className={cn(
              "h-3.5 w-3.5",
              change > 0 && "text-t-success",
              change < 0 && "text-red-600",
            )}
            aria-hidden
          />
          <span className="font-medium text-t-ink">
            {change > 0 ? "+" : ""}
            {change}%
          </span>{" "}
          vs previous period
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-t-muted">{hint}</p>
      )}
    </div>
  );
}

type Column<Row> = { label: string; value: (row: Row) => ReactNode; align?: "right" };

/** A chart with a title, a legend and a table view of the same numbers. */
export function ChartCard<Row>({
  title,
  description,
  series,
  rows,
  columns,
  children,
  action,
  className,
}: {
  title: string;
  description?: string;
  /** Shown as the legend when there is more than one. */
  series?: Series[];
  rows: Row[];
  columns: Column<Row>[];
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const [table, setTable] = useState(false);
  const tools = useCardTools(title);
  return (
    <>
      {tools.backdrop}
      <section
        className={cn(
          "rounded-lg border border-t-border bg-t-surface shadow-sm",
          tools.className,
          !tools.maximized && className,
        )}
      >
        <header className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3">
          <div>
            <h2 className="text-sm font-semibold text-t-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-t-muted">{description}</p>}
          </div>
          <div className="flex items-center gap-2">
            {action}
            <div
              role="group"
              aria-label={`${title} view`}
              className="inline-flex rounded-md bg-t-bg p-0.5 text-xs"
            >
              {(["Chart", "Table"] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  aria-pressed={table === (view === "Table")}
                  onClick={() => setTable(view === "Table")}
                  className={cn(
                    "rounded px-2 py-1 font-medium",
                    table === (view === "Table")
                      ? "bg-t-surface text-t-ink shadow-sm"
                      : "text-t-muted",
                  )}
                >
                  {view}
                </button>
              ))}
            </div>
            {tools.buttons}
          </div>
        </header>
        {!tools.collapsed && series && series.length > 1 && !table && (
          <ul
            className="flex flex-wrap gap-x-4 gap-y-1 px-5 pt-3 text-xs text-t-muted"
            aria-label="Legend"
          >
            {series.map((entry) => (
              <li key={entry.key} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ background: entry.color }}
                  aria-hidden
                />
                {entry.label}
              </li>
            ))}
          </ul>
        )}
        {!tools.collapsed && (
          <div className="p-4 pt-3">
            {table ? (
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wide text-t-muted">
                      {columns.map((column) => (
                        <th
                          key={column.label}
                          className={cn(
                            "pb-2 font-medium",
                            column.align === "right" && "text-right",
                          )}
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-t-border">
                    {rows.map((row, index) => (
                      <tr key={index}>
                        {columns.map((column) => (
                          <td
                            key={column.label}
                            className={cn(
                              "py-1.5 tabular-nums",
                              column.align === "right" && "text-right",
                            )}
                          >
                            {column.value(row)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : rows.length === 0 ? (
              <p className="grid h-56 place-items-center text-sm text-t-muted">
                No data for this selection.
              </p>
            ) : (
              children
            )}
          </div>
        )}
      </section>
    </>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  format,
  labelFormat,
}: TooltipProps<number, string> & {
  series: Series[];
  format: (value: number) => string;
  labelFormat: (label: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold text-t-ink">{labelFormat(String(label))}</p>
      {series.map((entry) => {
        const point = payload.find((item) => item.dataKey === entry.key);
        if (point?.value == null) return null;
        return (
          <p key={entry.key} className="flex items-center gap-1.5 text-t-muted">
            <span className="h-2 w-2 rounded-sm" style={{ background: entry.color }} aria-hidden />
            {entry.label}
            <span className="ml-auto pl-3 font-medium tabular-nums text-t-ink">
              {format(Number(point.value))}
            </span>
          </p>
        );
      })}
    </div>
  );
}

const axis = {
  tick: { fill: "var(--t-muted)", fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

/** Values over time, one line per series. */
export function TimeLineChart<Row extends Record<string, unknown>>({
  data,
  x,
  series,
  format = formatNumber,
  height = 220,
}: {
  data: Row[];
  x: keyof Row & string;
  series: Series[];
  format?: (value: number) => string;
  height?: number;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--viz-grid)" vertical={false} />
          <XAxis dataKey={x} tickFormatter={formatDay} minTickGap={24} {...axis} />
          <YAxis width={56} tickFormatter={(value: number) => format(value)} {...axis} />
          <Tooltip
            cursor={{ stroke: "var(--t-muted)", strokeDasharray: "3 3" }}
            content={<ChartTooltip series={series} format={format} labelFormat={formatDay} />}
          />
          {series.map((entry) => (
            <Line
              key={entry.key}
              type="monotone"
              dataKey={entry.key}
              name={entry.label}
              stroke={entry.color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--t-surface)" }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Counts per category or period; `stacked` adds the series up. */
export function SeriesBarChart<Row extends Record<string, unknown>>({
  data,
  x,
  series,
  stacked = false,
  format = formatNumber,
  xFormat = (value: string) => value,
  height = 240,
}: {
  data: Row[];
  x: keyof Row & string;
  series: Series[];
  stacked?: boolean;
  format?: (value: number) => string;
  xFormat?: (value: string) => string;
  height?: number;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid stroke="var(--viz-grid)" vertical={false} />
          <XAxis dataKey={x} tickFormatter={xFormat} minTickGap={8} {...axis} />
          <YAxis
            width={48}
            tickFormatter={(value: number) => format(value)}
            allowDecimals={false}
            {...axis}
          />
          <Tooltip
            cursor={{ fill: "var(--t-bg)" }}
            content={<ChartTooltip series={series} format={format} labelFormat={xFormat} />}
          />
          {series.map((entry, index) => (
            <Bar
              key={entry.key}
              dataKey={entry.key}
              name={entry.label}
              fill={entry.color}
              {...(stacked ? { stackId: "stack" } : {})}
              maxBarSize={28}
              stroke="var(--t-surface)"
              strokeWidth={stacked ? 1 : 0}
              radius={
                stacked ? (index === series.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]) : [4, 4, 0, 0]
              }
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
