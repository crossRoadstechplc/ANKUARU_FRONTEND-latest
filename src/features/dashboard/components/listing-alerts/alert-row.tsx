import { Link } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import type { ListingAlert } from "@/features/dashboard/api/alerts.api";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import {
  useDeleteListingAlert,
  useSaveListingAlert,
} from "@/features/dashboard/hooks/use-listing-alerts";
import { describe } from "@/features/dashboard/lib/listing-alert-options";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

export function AlertRow({ alert }: { alert: ListingAlert }) {
  const { t, tx } = useLanguage();
  const save = useSaveListingAlert();
  const remove = useDeleteListingAlert();
  const { id, created_at: _created, updated_at: _updated, ...input } = alert;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-semibold", !alert.enabled && "text-t-muted")}>
          {alert.name}
          {!alert.enabled && <span className="ml-2 text-xs font-normal">{t("al.paused")}</span>}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {describe(alert).map((part) => (
            <span
              key={part}
              className="rounded-full border border-t-border bg-t-bg px-2 py-0.5 text-xs text-t-muted"
            >
              {part}
            </span>
          ))}
        </div>
        {save.error || remove.error ? (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {tx((save.error ?? remove.error)?.message ?? "")}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <label className="flex items-center gap-2 text-xs text-t-muted">
          <input
            type="checkbox"
            role="switch"
            checked={alert.enabled}
            disabled={save.isPending}
            onChange={(event) =>
              save.mutate({ id, input: { ...input, enabled: event.target.checked } })
            }
            className="h-4 w-4 accent-[var(--t-primary)]"
          />
          {t("al.on")}
        </label>
        <Link to="/dashboard/alerts/$alertId" params={{ alertId: id }} className={wsButton.default}>
          <Pencil className="h-3.5 w-3.5" aria-hidden /> {t("common.edit")}
        </Link>
        <button
          type="button"
          className={wsButton.default}
          aria-label={t("al.deleteNamed", { name: alert.name })}
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(t("al.deleteConfirm", { name: alert.name }))) remove.mutate(id);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </li>
  );
}
