import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";

import { fetchMyAnnouncements } from "@/features/dashboard/api/notifications.api";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { WsCard } from "@/features/dashboard/components/ui/workspace";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

/** The newest announcements from the ANKUARU team; hidden until there is one. */
export function LatestAnnouncements() {
  const { t } = useLanguage();
  const { data } = useQuery({
    queryKey: queryKeys.me.announcements,
    queryFn: fetchMyAnnouncements,
  });
  const items = (data ?? []).slice(0, 3);
  if (items.length === 0) return null;

  return (
    <WsCard
      title={t("dash.nav.announcements")}
      icon={Megaphone}
      flush
      extra={
        <Link to="/dashboard/announcements" className={wsButton.link}>
          {t("common.viewAll")}
        </Link>
      }
    >
      <ul className="divide-y divide-t-border">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to="/dashboard/announcements"
              className={cn(
                "flex gap-3 px-5 py-3.5 transition-colors hover:bg-t-bg",
                !item.read_at && "bg-t-primary/5",
              )}
            >
              <span
                className={cn(
                  "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                  item.read_at ? "bg-transparent" : "bg-t-primary",
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-t-ink">
                    {item.title}
                    {!item.read_at && <span className="sr-only">{t("ann.newSr")}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-t-muted">
                    {formatDashDate(item.created_at)}
                  </span>
                </span>
                <span className="mt-0.5 line-clamp-2 text-sm text-t-muted">{item.body}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </WsCard>
  );
}
