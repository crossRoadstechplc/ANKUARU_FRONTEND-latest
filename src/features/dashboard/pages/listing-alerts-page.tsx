import { Link, useNavigate } from "@tanstack/react-router";
import { BellRing, Plus } from "lucide-react";
import { useState } from "react";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { AlertForm } from "@/features/dashboard/components/listing-alerts/alert-form";
import { AlertRow } from "@/features/dashboard/components/listing-alerts/alert-row";
import { RecentMatches } from "@/features/dashboard/components/listing-alerts/recent-matches";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { useListingAlerts } from "@/features/dashboard/hooks/use-listing-alerts";
import { useNotifications } from "@/features/dashboard/hooks/use-notifications";
import { useLanguage } from "@/shared/i18n/use-language";

/** Saved listing searches: a notification arrives whenever a matching listing goes live. */
export function ListingAlertsPage() {
  const { t, tx } = useLanguage();
  const { alerts, isPending, error } = useListingAlerts();
  const notifications = useNotifications();
  const hasMatches = notifications.data.some((item) => item.kind === "listing_alert");
  // Only a trader with no alerts and no matches yet starts on the form to create one;
  // anyone with history sees their alerts and recent matches.
  const firstAlert =
    !isPending && !error && !notifications.isPending && alerts.length === 0 && !hasMatches;
  // Cancel starts the form again; once an alert is saved, the list takes its place.
  const [formKey, setFormKey] = useState(0);

  return (
    <>
      <PageHeader
        title={t("dash.nav.alerts")}
        extra={
          firstAlert ? undefined : (
            <Link to="/dashboard/alerts/new" className={wsButton.primary}>
              <Plus className="h-4 w-4" aria-hidden /> {t("al.newAlert")}
            </Link>
          )
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {firstAlert ? (
          <AlertForm key={formKey} alert={null} onDone={() => setFormKey((key) => key + 1)} />
        ) : (
          <DashPanel title={t("al.yourAlerts")}>
            {error ? (
              <p role="alert" className="text-sm text-red-600">
                {tx(error.message)}
              </p>
            ) : isPending ? (
              <p className="text-sm text-t-muted">{t("common.loading")}</p>
            ) : alerts.length === 0 ? (
              <div className="py-8 text-center">
                <BellRing className="mx-auto h-8 w-8 text-t-muted" aria-hidden />
                <p className="mt-3 text-sm font-semibold">{t("al.noneNow")}</p>
                <p className="mt-1 text-sm text-t-muted">
                  {t("al.earlierMatches")}
                </p>
                <Link to="/dashboard/alerts/new" className={`${wsButton.primary} mt-4 inline-flex`}>
                  <Plus className="h-4 w-4" aria-hidden /> {t("al.newAlert")}
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-t-border">
                {alerts.map((alert) => (
                  <AlertRow key={alert.id} alert={alert} />
                ))}
              </ul>
            )}
          </DashPanel>
        )}
        <RecentMatches />
      </div>
    </>
  );
}

/** Creates an alert, or edits the one named by `alertId`, on its own page. */
export function ListingAlertFormPage({ alertId }: { alertId?: string }) {
  const { t, tx } = useLanguage();
  const navigate = useNavigate();
  const { alerts, isPending, error } = useListingAlerts();
  const alert = alertId ? alerts.find((item) => item.id === alertId) : null;
  const back = { to: "/dashboard/alerts", label: t("dash.nav.alerts") };
  const done = () => void navigate({ to: "/dashboard/alerts" });

  if (alertId && !alert) {
    return (
      <>
        <PageHeader title={t("al.editAlert")} back={back} />
        <DashPanel title={t("al.details")} className="mx-auto w-full max-w-4xl">
          {isPending ? (
            <p className="text-sm text-t-muted">{t("common.loading")}</p>
          ) : (
            <p role="alert" className="text-sm text-red-600">
              {error ? tx(error.message) : t("al.gone")}
            </p>
          )}
        </DashPanel>
      </>
    );
  }
  return (
    <>
      <PageHeader title={alert ? alert.name : t("al.newAlert")} back={back} />
      <AlertForm key={alert?.id ?? "new"} alert={alert ?? null} onDone={done} />
    </>
  );
}
