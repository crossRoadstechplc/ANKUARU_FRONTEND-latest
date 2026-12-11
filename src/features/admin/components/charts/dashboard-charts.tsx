import { ArrowDown, ArrowUp } from "lucide-react";
import { useId, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";

import { formatNumber, type Series } from "@/features/admin/components/charts/charts";
import { cn } from "@/shared/lib/utils";

const axis = {
  tick: { fill: "var(--t-muted)", fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const;

/** A white card with a title row, like the dashboard's chart and table panels. */
export function Panel({
  title,
  action,
  children,
  className,
  flush = false,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Let tables run edge to edge. */
  flush?: boolean;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-t-border bg-t-surface",
        className,
      )}
    >
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-t-border px-4">
        <h2 className="text-sm font-semibold text-t-ink">{title}</h2>
        {action}
      </header>
      <div className={cn("flex-1", !flush && "p-4")}>{children}</div>
    </section>
  );
}

/** A headline figure with its change and a small trend line, as on the analysis page. */
export function KpiCard({
  label,
  value,
  change,
  trend,
  hint = "vs. previous period",
  color = "var(--viz-1)",
}: {
  label: string;
  value: string;
  /** Percentage change against the previous period; omit when unknown. */
  change?: number | null | undefined;
  trend: number[];
  hint?: string;
  color?: string;
}) {
  const id = useId().replace(/:/g, "");
  const data = trend.map((y, x) => ({ x, y }));
  return (
    <section className="rounded-xl border border-t-border bg-t-surface px-4 pb-2.5 pt-3.5">
      <p className="text-[13px] text-t-muted">{label}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2.5">
        <span className="font-display text-[22px] font-semibold leading-tight tabular-nums text-t-ink">
          {value}
        </span>
        {change != null && Number.isFinite(change) && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-[13px] font-medium tabular-nums",
              change >= 0 ? "text-t-success" : "text-red-600",
            )}
          >
            {change >= 0 ? (
              <ArrowUp className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <ArrowDown className="h-3.5 w-3.5" aria-hidden />
            )}
            {Math.abs(change)}%
          </span>
        )}
      </p>
      <p className="mt-1 text-xs text-t-muted">{hint}</p>
      <div className="-mx-1 mt-2 h-10" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="y"
              stroke={color}
              strokeWidth={2}
              fill={`url(#spark-${id})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function Tip({
  active,
  payload,
  label,
  series,
  labelFormat = String,
}: TooltipProps<number, string> & {
  series: Series[];
  labelFormat?: (label: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs shadow-md">
      {label !== undefined && (
        <p className="mb-1 font-semibold text-t-ink">{labelFormat(String(label))}</p>
      )}
      {series.map((entry) => {
        const point = payload.find((item) => item.dataKey === entry.key);
        if (point?.value == null) return null;
        return (
          <p key={entry.key} className="flex items-center gap-1.5 text-t-muted">
            <span className="h-2 w-2 rounded-sm" style={{ background: entry.color }} aria-hidden />
            {entry.label}
            <span className="ml-auto pl-3 font-medium tabular-nums text-t-ink">
              {formatNumber(Number(point.value))}
            </span>
          </p>
        );
      })}
    </div>
  );
}

/** Values over time as filled areas, one per series. */
export function TrendAreaChart<Row extends Record<string, unknown>>({
  data,
  x,
  series,
  xFormat = String,
  height = 300,
}: {
  data: Row[];
  x: keyof Row & string;
  series: Series[];
  xFormat?: (value: string) => string;
  height?: number;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            {series.map((entry) => (
              <linearGradient
                key={entry.key}
                id={`area-${id}-${entry.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={entry.color} stopOpacity={0.24} />
                <stop offset="100%" stopColor={entry.color} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--viz-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey={x} tickFormatter={xFormat} minTickGap={20} {...axis} />
          <YAxis width={44} allowDecimals={false} {...axis} />
          <Tooltip
            cursor={{ stroke: "var(--t-muted)", strokeDasharray: "3 3" }}
            content={<Tip series={series} labelFormat={xFormat} />}
          />
          {series.map((entry) => (
            <Area
              key={entry.key}
              type="monotone"
              dataKey={entry.key}
              name={entry.label}
              stroke={entry.color}
              strokeWidth={2}
              fill={`url(#area-${id}-${entry.key})`}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--t-surface)" }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Shares of a whole as a ring, with a legend below. */
export function DonutChart({
  data,
  height = 220,
  centerLabel,
}: {
  data: { label: string; value: number; color: string }[];
  height?: number;
  /** Shown in the ring's centre, e.g. the total. */
  centerLabel?: { value: string; caption: string };
}) {
  const series = data.map((slice) => ({
    key: slice.label,
    label: slice.label,
    color: slice.color,
  }));
  return (
    <div>
      <div className="relative" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <div className="rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs shadow-md">
                    <span className="font-semibold text-t-ink">{payload[0].name}</span>
                    <span className="ml-3 tabular-nums text-t-muted">
                      {formatNumber(Number(payload[0].value))}
                    </span>
                  </div>
                ) : null
              }
            />
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              stroke="var(--t-surface)"
              strokeWidth={2}
            >
              {data.map((slice) => (
                <Cell key={slice.label} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {centerLabel && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="font-display text-2xl font-semibold tabular-nums text-t-ink">
                {centerLabel.value}
              </p>
              <p className="text-xs text-t-muted">{centerLabel.caption}</p>
            </div>
          </div>
        )}
      </div>
      <ul
        className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs"
        aria-label="Legend"
      >
        {series.map((entry, index) => (
          <li key={entry.key} className="inline-flex items-center gap-1.5 text-t-ink/80">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: entry.color }}
              aria-hidden
            />
            {entry.label}
            <span className="tabular-nums text-t-muted">{formatNumber(data[index]!.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One bar per category, laid sideways so long names stay readable. */
export function HorizontalBarChart<Row extends Record<string, unknown>>({
  data,
  y,
  series,
  height,
  stacked = false,
}: {
  data: Row[];
  y: keyof Row & string;
  series: Series[];
  height?: number;
  stacked?: boolean;
}) {
  return (
    <div style={{ height: height ?? Math.max(160, data.length * 40 + 30) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--viz-grid)" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} {...axis} />
          <YAxis type="category" dataKey={y} width={112} {...axis} />
          <Tooltip cursor={{ fill: "var(--t-bg)" }} content={<Tip series={series} />} />
          {series.map((entry, index) => (
            <Bar
              key={entry.key}
              dataKey={entry.key}
              name={entry.label}
              fill={entry.color}
              maxBarSize={22}
              stroke="var(--t-surface)"
              strokeWidth={stacked ? 1 : 0}
              {...(stacked ? { stackId: "stack" } : {})}
              radius={
                stacked ? (index === series.length - 1 ? [0, 4, 4, 0] : [0, 0, 0, 0]) : [0, 4, 4, 0]
              }
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A segmented control, e.g. 30 days / 90 days / 6 months. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex overflow-hidden rounded-lg border border-t-border bg-t-surface"
    >
      {options.map((option, index) => (
        <button
          key={String(option.value)}
          type="button"
          data-compact
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-9 px-4 text-sm transition-colors",
            index > 0 && "border-l border-t-border",
            option.value === value
              ? "bg-t-primary font-medium text-[var(--t-on-primary)]"
              : "text-t-ink/80 hover:bg-t-bg",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
