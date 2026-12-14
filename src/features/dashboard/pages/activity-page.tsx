import { History } from "lucide-react";

import { ActivityList } from "@/features/dashboard/components/activity-list";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, WsCard } from "@/features/dashboard/components/ui/workspace";
import { useTraderActivity } from "@/features/dashboard/hooks/use-trader-desk";
import { useLanguage } from "@/shared/i18n/use-language";

/** Everything that happened on the trader's account, as one timeline. */
export function ActivityPage() {
  const { t } = useLanguage();
  const { items, isPending } = useTraderActivity();
  return (
    <>
      <PageHeader
        title={t("dash.nav.activity")}
        subtitle={t("act.subtitle")}
      />
      <WsCard title={t("act.timeline")} icon={History} className="w-full">
        {isPending ? (
          <TableRowsSkeleton rows={5} label={t("act.loading")} />
        ) : (
          <ActivityList items={items} />
        )}
      </WsCard>
    </>
  );
}
