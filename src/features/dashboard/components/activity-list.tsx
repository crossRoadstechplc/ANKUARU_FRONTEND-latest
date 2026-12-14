import {
  Bell,
  BellRing,
  Bookmark,
  Eye,
  Flag,
  KeyRound,
  MessageSquare,
  PenLine,
  RefreshCw,
  Send,
} from "lucide-react";

import { formatDashDate, type DashActivity } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

const KINDS = {
  inquiry: { icon: MessageSquare, dot: "border-sky-500 text-sky-600" },
  view: { icon: Eye, dot: "border-t-border text-t-muted" },
  reply: { icon: Send, dot: "border-violet-500 text-violet-600" },
  post: { icon: PenLine, dot: "border-t-primary text-t-primary" },
  save: { icon: Bookmark, dot: "border-amber-500 text-amber-600" },
  moderation: { icon: Flag, dot: "border-red-500 text-red-600" },
  inquiry_update: { icon: RefreshCw, dot: "border-sky-500 text-sky-600" },
  alert_match: { icon: BellRing, dot: "border-emerald-600 text-emerald-700" },
  resource_access: { icon: KeyRound, dot: "border-amber-500 text-amber-600" },
} as const;

/** Events as a vertical timeline, newest first, as Ant Design's Timeline. */
export function ActivityList({ items }: { items: DashActivity[] }) {
  const { t } = useLanguage();
  if (items.length === 0)
    return (
      <EmptyHint
        icon={Bell}
        title={t("act.empty")}
        description={t("act.emptyText")}
      />
    );
  return (
    <ol className="relative">
      {items.map((item, index) => {
        const kind = KINDS[item.kind];
        const Icon = kind.icon;
        const last = index === items.length - 1;
        return (
          <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0">
            {!last && (
              <span
                aria-hidden
                className="absolute left-[11px] top-7 h-[calc(100%-1.5rem)] w-px bg-t-border"
              />
            )}
            <span
              className={cn(
                "relative grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 bg-t-surface",
                kind.dot,
              )}
            >
              <Icon className="h-3 w-3" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm text-t-ink">{item.title}</p>
              <p className="mt-0.5 truncate text-xs text-t-muted">{item.detail}</p>
            </div>
            <time dateTime={item.at} className="shrink-0 pt-0.5 text-xs tabular-nums text-t-muted">
              {formatDashDate(item.at)}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
