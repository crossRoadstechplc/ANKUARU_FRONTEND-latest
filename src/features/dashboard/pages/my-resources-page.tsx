import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ExternalLink, KeyRound, Mail } from "lucide-react";

import { fetchMyResourceRequests, type MyResourceRequest } from "@/features/admin/api/content.api";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PageHeader, StatusTag } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { queryKeys } from "@/shared/api/query-keys";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * The resources the trader asked for. An approved one opens from here, and
 * was also emailed to them; the others show where the request stands.
 */
export function MyResourcesPage() {
  const { t } = useLanguage();
  const requests = useQuery({
    queryKey: queryKeys.me.resourceRequests,
    queryFn: fetchMyResourceRequests,
  });
  const items = requests.data ?? [];

  return (
    <>
      <PageHeader title={t("dash.nav.myResources")} subtitle={t("myres.intro")} />
      <DashPanel title={t("myres.requests", { count: formatNumber(items.length) })}>
        {requests.isPending ? (
          <div role="status" aria-label={t("common.loading")} className="space-y-3">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-16 animate-pulse rounded-md bg-t-bg" />
            ))}
          </div>
        ) : requests.isError ? (
          <p role="alert" className="text-sm text-t-muted">
            {t("myres.loadFailed")}{" "}
            <button type="button" onClick={() => void requests.refetch()} className={wsButton.link}>
              {t("common.retry")}
            </button>
          </p>
        ) : items.length === 0 ? (
          <EmptyHint
            icon={KeyRound}
            title={t("myres.empty")}
            action={
              <Link to="/resources" className={emptyHintActionClass}>
                {t("myres.browse")}
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-t-border">
            {items.map((request) => (
              <ResourceRow key={request.id} request={request} />
            ))}
          </ul>
        )}
      </DashPanel>
    </>
  );
}

function ResourceRow({ request }: { request: MyResourceRequest }) {
  const { t } = useLanguage();
  const approved = request.status === "Approved";
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-t-ink">
          {request.resource_title}
          <StatusTag status={request.status} />
        </p>
        <p className="text-xs text-t-muted">
          {[request.resource_type, request.resource_provider].filter(Boolean).join(" · ")}
          {" · "}
          {t("myres.asked", { date: formatDashDate(request.created_at) })}
        </p>
        <p className="line-clamp-2 text-sm text-t-ink/80">{request.resource_summary}</p>
        {request.delivery_email &&
          (approved ? request.emailed_at : request.status === "Pending") && (
            <p className="flex items-center gap-1.5 text-xs text-t-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {t(approved ? "myres.emailedTo" : "myres.willEmail", {
                email: request.delivery_email,
              })}
            </p>
          )}
        {request.decision_note && !approved && (
          <p className="text-xs text-t-muted">{request.decision_note}</p>
        )}
      </div>
      <div className="flex shrink-0 gap-2">
        {approved && request.resource_link && (
          <a
            href={request.resource_link}
            target="_blank"
            rel="noopener noreferrer"
            className={wsButton.primary}
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            {t("myres.open")}
          </a>
        )}
        <Link
          to="/resources/$resourceId"
          params={{ resourceId: request.resource_id }}
          className={wsButton.default}
        >
          {t("myres.view")}
        </Link>
      </div>
    </li>
  );
}
