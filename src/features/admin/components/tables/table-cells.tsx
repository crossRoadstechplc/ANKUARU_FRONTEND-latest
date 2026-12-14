import { Eye, LoaderCircle, MoreHorizontal, Pencil, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * A name with a second line, for a table's first column. A second line that is
 * a reference (e.g. ANK-OFR-1254) is set in monospace, as in pro admin tables.
 */
export function AvatarCell({
  name,
  sub,
  subLang,
  mono,
}: {
  name: ReactNode;
  sub?: ReactNode;
  /** e.g. "am" when the second line is the Amharic name. */
  subLang?: string;
  /** Show the second line in monospace; on by default for reference-like text. */
  mono?: boolean;
  /** Kept for callers from the tiled design; no longer shown. */
  letter?: ReactNode;
}) {
  const monospace = mono ?? (typeof sub === "string" && /^[A-Z]{2,}-[\w-]+$/.test(sub));
  return (
    <div className="min-w-0">
      <p className="truncate text-t-ink">{name}</p>
      {sub && (
        <p
          lang={subLang}
          className={cn(
            "truncate text-xs text-t-muted",
            monospace && "font-mono text-[12px] tracking-tight",
          )}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

/** A plain category label, e.g. a commodity. */
export function Chip({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap text-t-ink">{children}</span>;
}

const TONES = {
  good: "border-t-success/30 bg-t-success/10 text-t-success",
  info: "border-blue-200 bg-blue-50 text-blue-700",
  warn: "border-amber-200 bg-amber-50 text-amber-800",
  bad: "border-red-200 bg-red-50 text-red-700",
  neutral: "border-t-border bg-t-bg text-t-ink/70",
} as const;
export type Tone = keyof typeof TONES;

const STATUS_TONES: Record<string, Tone> = {
  Active: "good",
  Published: "good",
  Approved: "good",
  "Pending Review": "warn",
  Pending: "warn",
  "Closing Soon": "warn",
  Flagged: "bad",
  Rejected: "bad",
  Suspended: "bad",
  Closed: "neutral",
  Draft: "info",
  Inactive: "neutral",
};

/** A status as a small tag; the tone follows the status unless one is given. */
export function StatusDot({ status, tone }: { status: string; tone?: Tone }) {
  const { tx } = useLanguage();
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded border px-2 py-px text-xs leading-5",
        TONES[tone ?? STATUS_TONES[status] ?? "neutral"],
      )}
    >
      {tx(status)}
    </span>
  );
}

/** A row's main action as a text link, e.g. "Edit" or "View". */
const ICON_TONE = {
  /** View, preview and other neutral actions. */
  neutral: "text-t-primary hover:bg-t-primary/10",
  /** Approve, publish: moves something forward. */
  success: "text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400",
  /** Decline: holds something back. */
  danger: "text-red-600 hover:bg-red-500/10 dark:text-red-400",
} as const;

/**
 * One row action as an icon. The tooltip names the action and the accessible
 * name says what it acts on; while `busy` it shows a spinner.
 */
export function IconAction({
  label,
  title,
  icon: Icon,
  onClick,
  tone = "neutral",
  disabled = false,
  busy = false,
}: {
  /** The accessible name, e.g. "Approve ANK-OFR-1254". */
  label: string;
  /** The tooltip, e.g. "Approve". */
  title: string;
  icon: LucideIcon;
  onClick: () => void;
  tone?: keyof typeof ICON_TONE;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      data-compact
      onClick={onClick}
      disabled={disabled || busy}
      aria-label={label}
      title={title}
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary disabled:pointer-events-none disabled:opacity-40",
        ICON_TONE[tone],
      )}
    >
      {busy ? (
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Icon className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}

/** The row's main action as an icon; `text` becomes its tooltip (View when no icon is given). */
export function HoverButton({
  label,
  text,
  icon = Eye,
  onClick,
}: {
  /** The accessible name, e.g. "View ANK-OFR-1254". */
  label: string;
  /** The tooltip, e.g. "View". */
  text: string;
  icon?: LucideIcon;
  onClick: () => void;
}) {
  return <IconAction label={label} title={text} icon={icon} onClick={onClick} />;
}

/** The "Edit" action at the end of a row. */
export function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  const { t } = useLanguage();
  return <IconAction label={label} title={t("common.edit")} icon={Pencil} onClick={onClick} />;
}

export type RowMenuItem =
  | {
      label: string;
      icon?: LucideIcon;
      onSelect: () => void;
      danger?: boolean;
      disabled?: boolean;
    }
  | "separator"
  | false
  | null
  | undefined;

/** The "⋯" menu at the end of a row. Falsy items are skipped. */
export function RowMenu({ label, items }: { label: string; items: RowMenuItem[] }) {
  const { t } = useLanguage();
  const shown = items.filter(Boolean) as Exclude<RowMenuItem, false | null | undefined>[];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-compact
          aria-label={label}
          title={t("adm.moreActions")}
          className="grid h-8 w-8 place-items-center rounded-lg text-t-muted hover:bg-t-bg hover:text-t-ink"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="theme-digital admin-console w-48 border-t-border bg-t-surface text-t-ink"
      >
        {shown.map((item, index) =>
          item === "separator" ? (
            <DropdownMenuSeparator key={`separator-${index}`} />
          ) : (
            <DropdownMenuItem
              key={item.label}
              disabled={item.disabled}
              onSelect={item.onSelect}
              className={cn(item.danger && "text-red-700 focus:text-red-700")}
            >
              {item.icon && <item.icon className="h-4 w-4" aria-hidden />}
              {item.label}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The row's action buttons, aligned like the mockup. */
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-end gap-0.5">{children}</div>;
}
