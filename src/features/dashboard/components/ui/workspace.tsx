import { Link } from "@tanstack/react-router";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";
import { isMessageKey, translate } from "@/shared/i18n/translate";

/**
 * Building blocks for the trader workspace, modelled on an Ant Design admin:
 * a page header with actions, flat white cards, small bordered tags and a
 * segmented control.
 */

/** The page's title, an optional back link and its main actions. */
export function PageHeader({
  title,
  subtitle,
  extra,
  back,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  extra?: ReactNode;
  back?: { to: string; label: string };
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {back && (
          <Link
            to={back.to}
            search={{}}
            aria-label={back.label}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-t-muted hover:bg-t-surface hover:text-t-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight text-t-ink">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-t-muted">{subtitle}</p>}
        </div>
      </div>
      {extra && <div className="flex shrink-0 flex-wrap items-center gap-2">{extra}</div>}
    </div>
  );
}

/** A titled white card. `flush` lets tables run edge to edge. */
export function WsCard({
  title,
  icon: Icon,
  extra,
  flush = false,
  className,
  bodyClassName,
  children,
}: {
  title?: ReactNode;
  icon?: LucideIcon;
  extra?: ReactNode;
  flush?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-lg border border-t-border bg-t-surface",
        className,
      )}
    >
      {title && (
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-t-border px-5 py-3">
          <h2 className="flex min-w-0 items-center gap-2 text-base font-semibold text-t-ink">
            {Icon && <Icon className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />}
            <span className="truncate">{title}</span>
          </h2>
          {extra}
        </header>
      )}
      <div className={cn("flex-1", !flush && "p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

const TAG_TONES = {
  green: "border-emerald-300/70 bg-emerald-50 text-emerald-700",
  blue: "border-sky-300/70 bg-sky-50 text-sky-700",
  gold: "border-amber-300/70 bg-amber-50 text-amber-800",
  red: "border-red-300/70 bg-red-50 text-red-700",
  purple: "border-violet-300/70 bg-violet-50 text-violet-700",
  default: "border-t-border bg-t-bg text-t-muted",
} as const;

export type TagTone = keyof typeof TAG_TONES;

/** A small bordered label, as Ant Design's Tag. */
export function Tag({ tone = "default", children }: { tone?: TagTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "ws-tag inline-flex h-[22px] items-center whitespace-nowrap rounded border px-2 text-xs font-medium",
        TAG_TONES[tone],
      )}
      data-tone={tone}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, TagTone> = {
  Active: "green",
  "Closing Soon": "gold",
  "Pending Review": "blue",
  Draft: "default",
  Flagged: "red",
  Rejected: "red",
  Closed: "default",
  Expired: "default",
  New: "blue",
  Responded: "purple",
  Resolved: "green",
  Approved: "green",
  Pending: "gold",
  Revoked: "red",
};

/** A status in the reader's language; unknown statuses pass through. */
export function statusLabel(status: string): string {
  const key = `dash.status.${status.replace(/\s+/g, "")}`;
  return isMessageKey(key) ? translate(key) : status;
}

/** A listing or inquiry status, coloured the same way everywhere. */
export function StatusTag({ status }: { status: string }) {
  useLanguage(); // re-render on language change
  return <Tag tone={STATUS_TONE[status] ?? "default"}>{statusLabel(status)}</Tag>;
}

/** A listing's marketplace type. */
export function IntentTag({ intent }: { intent: "buy" | "sell" }) {
  const { t } = useLanguage();
  return (
    <Tag tone={intent === "buy" ? "blue" : "gold"}>
      {intent === "buy" ? t("dash.buyRequest") : t("dash.sellOffer")}
    </Tag>
  );
}

/** A row of mutually exclusive options, as Ant Design's Segmented. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode; icon?: LucideIcon }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-md bg-t-bg p-0.5 ring-1 ring-inset ring-t-border"
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-[13px] transition-colors",
              active
                ? "bg-t-surface font-medium text-t-ink shadow-sm"
                : "text-t-muted hover:text-t-ink",
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** "▲ 12%" against the previous period; nothing when there is no basis. */
export function Trend({ change }: { change: number | null }) {
  const { t } = useLanguage();
  if (change === null) return <span className="text-xs text-t-muted">{t("dash.noEarlierData")}</span>;
  const up = change >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
        up ? "text-emerald-600" : "text-red-600",
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {Math.abs(change)}%
      <span className="sr-only">{up ? " up" : " down"} on the previous period</span>
    </span>
  );
}

/** Initials in a circle, for a person or business. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-t-soft text-[11px] font-semibold text-t-primary",
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}
