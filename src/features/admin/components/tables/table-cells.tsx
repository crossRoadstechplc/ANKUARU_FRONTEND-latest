import { MoreHorizontal, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";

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
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded border px-2 py-px text-xs leading-5",
        TONES[tone ?? STATUS_TONES[status] ?? "neutral"],
      )}
    >
      {status}
    </span>
  );
}

/** A row's main action as a text link, e.g. "Edit" or "View". */
export function HoverButton({
  label,
  text,
  onClick,
}: {
  /** The accessible name, e.g. "View ANK-OFR-1254". */
  label: string;
  /** The visible word, e.g. "View". */
  text: string;
  /** Kept for callers from the icon design; no longer shown. */
  icon?: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-compact
      onClick={onClick}
      aria-label={label}
      className="h-8 whitespace-nowrap px-1 text-sm text-t-primary transition-colors hover:text-t-primary/75"
    >
      {text}
    </button>
  );
}

/** The "Edit" link at the end of a row. */
export function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <HoverButton label={label} text="Edit" onClick={onClick} />;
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
  const shown = items.filter(Boolean) as Exclude<RowMenuItem, false | null | undefined>[];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-compact
          aria-label={label}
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
  return <div className="flex items-center justify-end gap-2">{children}</div>;
}
