import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/features/dashboard/hooks/use-notifications";
import { useLanguage } from "@/shared/i18n/use-language";

/** Notifications written by the alert engine, newest first. */
export function RecentMatches() {
  const { t } = useLanguage();
  const { data, unread_count, isPending } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const matches = data.filter((item) => item.kind === "listing_alert");

  return (
    <DashPanel
      title={t("al.recentMatches")}
      action={
        unread_count > 0 ? (
          <button type="button" className={wsButton.link} onClick={() => markAll.mutate()}>
            {t("al.markAllRead")}
          </button>
        ) : undefined
      }
    >
      {isPending ? (
        <p className="text-sm text-t-muted">{t("common.loading")}</p>
      ) : matches.length === 0 ? (
        <p className="py-6 text-center text-sm text-t-muted">{t("al.noMatches")}</p>
      ) : (
        <ul className="divide-y divide-t-border">
          {matches.map((item) => (
            <li key={item.id} className="py-3 first:pt-0 last:pb-0">
              <MatchLink
                listingId={item.listing_id}
                onOpen={() => !item.read_at && markRead.mutate(item.id)}
              >
                <span className="flex items-start gap-2">
                  {!item.read_at && (
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-t-primary"
                      aria-label={t("al.unread")}
                    />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{item.title}</span>
                    {item.body ? (
                      <span className="block truncate text-xs text-t-muted">{item.body}</span>
                    ) : null}
                    <span className="block text-xs text-t-muted">
                      {formatDashDate(item.created_at)}
                    </span>
                  </span>
                </span>
              </MatchLink>
            </li>
          ))}
        </ul>
      )}
    </DashPanel>
  );
}

function MatchLink({
  listingId,
  onOpen,
  children,
}: {
  listingId: string | null;
  onOpen: () => void;
  children: ReactNode;
}) {
  if (!listingId) return <div>{children}</div>;
  return (
    <Link
      to="/explore/offers/$postId"
      params={{ postId: listingId }}
      onClick={onOpen}
      className="block rounded-md hover:bg-t-bg"
    >
      {children}
    </Link>
  );
}
