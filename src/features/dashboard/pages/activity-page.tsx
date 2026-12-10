import { History } from "lucide-react";

import { ActivityList } from "@/features/dashboard/components/activity-list";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, WsCard } from "@/features/dashboard/components/ui/workspace";
import { useTraderActivity } from "@/features/dashboard/hooks/use-trader-desk";

/** Everything that happened on the trader's account, as one timeline. */
export function ActivityPage() {
  const { items, isPending } = useTraderActivity();
  return (
    <>
      <PageHeader
        title="Activity"
        subtitle="Your listings, inquiries and their updates, alerts your listings matched, and resource access requests, newest first."
      />
      <WsCard title="Timeline" icon={History} className="w-full">
        {isPending ? (
          <TableRowsSkeleton rows={5} label="Loading activity" />
        ) : (
          <ActivityList items={items} />
        )}
      </WsCard>
    </>
  );
}
