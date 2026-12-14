import { History } from "lucide-react";
import { useState } from "react";

import { ActivityList } from "@/features/dashboard/components/activity-list";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, WsCard } from "@/features/dashboard/components/ui/workspace";
import { useTraderActivity } from "@/features/dashboard/hooks/use-trader-desk";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

const FILTERS = [
  { id: "mine", label: "act.filterMine" },
  { id: "all", label: "act.filterAll" },
] as const;

/**
 * Everything that happened on the trader's account, as one timeline. It opens
 * on what others did with the trader's own listings: views, inquiries, status
 * changes and alert matches.
 */
export function ActivityPage() {
  const { t } = useLanguage();
  const { items, isPending } = useTraderActivity();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("mine");
  const shown = filter === "mine" ? items.filter((item) => item.onMyListing) : items;

  return (
    <>
      <PageHeader title={t("dash.nav.activity")} subtitle={t("act.subtitle")} />
      <WsCard
        title={t("act.timeline")}
        icon={History}
        className="w-full"
        extra={
          <div
            role="group"
            aria-label={t("act.filterLabel")}
            className="flex rounded-lg bg-t-bg p-0.5 ring-1 ring-inset ring-t-border"
          >
            {FILTERS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
                className={cn(
                  "h-7 rounded-md px-2.5 text-xs font-semibold transition-colors",
                  filter === option.id
                    ? "bg-t-surface text-t-ink shadow-sm"
                    : "text-t-muted hover:text-t-ink",
                )}
              >
                {t(option.label)}
              </button>
            ))}
          </div>
        }
      >
        {isPending ? (
          <TableRowsSkeleton rows={5} label={t("act.loading")} />
        ) : filter === "mine" && shown.length === 0 && items.length > 0 ? (
          <p className="py-8 text-center text-sm text-t-muted">{t("act.noneMine")}</p>
        ) : (
          <ActivityList items={shown} />
        )}
      </WsCard>
    </>
  );
}
