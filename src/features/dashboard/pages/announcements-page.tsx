import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Megaphone } from "lucide-react";
import { useEffect, useRef } from "react";

import { FormAlert } from "@/features/auth/components/form-alert";
import { fetchMyAnnouncements } from "@/features/dashboard/api/notifications.api";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, WsCard } from "@/features/dashboard/components/ui/workspace";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { useMarkNotificationRead } from "@/features/dashboard/hooks/use-notifications";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage } from "@/shared/i18n/use-language";

/** Announcements from the ANKUARU team. Opening the page marks them read. */
export function AnnouncementsPage() {
  const { t, tx } = useLanguage();
  const announcements = useQuery({
    queryKey: queryKeys.me.announcements,
    queryFn: fetchMyAnnouncements,
  });
  const { mutate: markRead } = useMarkNotificationRead();
  const marked = useRef(new Set<string>());
  const data = announcements.data;
  const items = data ?? [];

  // The "New" tag stays until the page is left: the list is not refetched for it.
  useEffect(() => {
    for (const item of data ?? []) {
      if (item.read_at || marked.current.has(item.notification_id)) continue;
      marked.current.add(item.notification_id);
      markRead(item.notification_id);
    }
  }, [data, markRead]);

  return (
    <>
      <PageHeader title={t("dash.nav.announcements")} subtitle={undefined} />
      <WsCard flush>
        {announcements.isError ? (
          <div className="p-5">
            <FormAlert
              message={t("ann.loadFailed", { error: tx(announcements.error.message) })}
            />
          </div>
        ) : announcements.isPending ? (
          <div className="p-5">
            <TableRowsSkeleton rows={3} label={t("ann.loading")} />
          </div>
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyHint icon={Megaphone} title={t("ann.none")} />
          </div>
        ) : (
          <ul className="divide-y divide-t-border">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3 p-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-t-primary/10 text-t-primary">
                  <Megaphone className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-t-ink">{item.title}</p>
                    {!item.read_at && (
                      <span className="rounded-full bg-t-money/20 px-2 py-0.5 text-[11px] font-semibold text-t-ink">
                        {t("common.new")}
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-line text-sm leading-6 text-t-ink/90">{item.body}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-t-muted">
                    <span>{formatDashDate(item.created_at)}</span>
                    {item.link && (
                      <a
                        href={item.link}
                        className="inline-flex items-center gap-1 font-medium text-t-primary hover:underline"
                      >
                        {t("common.open")}
                        <ArrowRight className="h-3 w-3" aria-hidden />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </WsCard>
      <p className="mt-3 text-xs text-t-muted">
        <Link to="/dashboard" className="hover:text-t-primary">
          {t("ann.backToOverview")}
        </Link>
      </p>
    </>
  );
}
