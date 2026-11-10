import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  type TooltipProps,
} from "recharts";

import { Trend, WsCard } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import type { DayPoint } from "@/features/dashboard/lib/trader-stats";

/**
 * A headline figure over the chosen period: the total, the change on the
 * period before, and a small chart of each day.
 */
export function MetricCard({
  title,
  icon,
  value,
  change,
  series,
  chart,
  color,
  unit,
  footer,
  link,
}: {
  title: string;
  icon: LucideIcon;
  value: number;
  change: number | null;
  series: DayPoint[];
  chart: "area" | "bar";
  /** A CSS colour, normally one of the workspace's chart tokens. */
  color: string;
  /** What one day's value counts, for the tooltip ("inquiries"). */
  unit: string;
  footer?: ReactNode;
  link?: { to: string; label: string };
}) {
  const gradientId = `metric-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <WsCard
      title={title}
      icon={icon}
      extra={
        link && (
          <Link to={link.to} search={{}} className={wsButton.link} aria-label={link.label}>
            View
          </Link>
        )
      }
      bodyClassName="flex flex-col gap-3"
    >
      <div className="flex items-end justify-between gap-3">
        <p className="text-3xl font-semibold tabular-nums tracking-tight text-t-ink">
          {value.toLocaleString()}
        </p>
        <Trend change={change} />
      </div>
      <div className="h-28 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          {chart === "area" ? (
            <AreaChart data={series} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" hide />
              <Tooltip
                content={<DayTooltip unit={unit} />}
                cursor={{ stroke: "var(--t-border)" }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <BarChart data={series} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey="label" hide />
              <Tooltip content={<DayTooltip unit={unit} />} cursor={{ fill: "var(--t-bg)" }} />
              <Bar dataKey="value" fill={color} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      {footer && <div className="border-t border-t-border pt-3 text-sm text-t-muted">{footer}</div>}
    </WsCard>
  );
}

function DayTooltip({ active, payload, unit }: TooltipProps<number, string> & { unit: string }) {
  const point = payload?.[0]?.payload as DayPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-md border border-t-border bg-t-surface px-2.5 py-1.5 text-xs shadow-md">
      <p className="text-t-muted">{point.label}</p>
      <p className="font-medium tabular-nums text-t-ink">
        {point.value} {unit}
      </p>
    </div>
  );
}
