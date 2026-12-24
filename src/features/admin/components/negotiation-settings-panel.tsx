import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import {
  ALERT_EVENTS,
  fetchMarketplaceSettings,
  updateMarketplaceSettings,
  type AlertEvent,
  type NegotiationSettings,
} from "@/features/admin/api/negotiation.api";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { queryKeys } from "@/shared/api/query-keys";

type NumberKey = {
  [K in keyof NegotiationSettings]: NegotiationSettings[K] extends number ? K : never;
}[keyof NegotiationSettings];

/** Number settings with the limits the server enforces. */
const NUMBERS: { key: NumberKey; label: string; unit: string; min: number; max: number }[] = [
  {
    key: "dailyQuotationLimit",
    label: "Quotations a seller may submit a day",
    unit: "a day",
    min: 1,
    max: 1000,
  },
  {
    key: "defaultQuotationValidityDays",
    label: "Quotation validity, by default",
    unit: "days",
    min: 1,
    max: 90,
  },
  {
    key: "defaultOfferValidityDays",
    label: "Offer validity, by default",
    unit: "days",
    min: 1,
    max: 90,
  },
  {
    key: "dailyOfferLimit",
    label: "Offers a trader may make a day",
    unit: "a day",
    min: 1,
    max: 1000,
  },
  {
    key: "dailyMessageLimit",
    label: "Messages a trader may send a day",
    unit: "a day",
    min: 1,
    max: 10000,
  },
  {
    key: "messageAlertCooldownMinutes",
    label: "At most one message alert per conversation every",
    unit: "minutes",
    min: 0,
    max: 1440,
  },
  {
    key: "expiryReminderHours",
    label: "Remind sellers before a quotation expires",
    unit: "hours",
    min: 1,
    max: 168,
  },
  {
    key: "unansweredReminderDays",
    label: "Remind buyers of unanswered quotations after",
    unit: "days",
    min: 1,
    max: 30,
  },
];

const EVENT_LABEL: Record<AlertEvent, string> = {
  message_received: "New message",
  quotation_received: "Quotation received",
  quotation_updated: "Quotation edited",
  quotation_withdrawn: "Quotation withdrawn",
  quotation_shortlisted: "Quotation shortlisted",
  quotation_declined: "Quotation declined",
  quotation_accepted: "Quotation accepted",
  quotation_expired: "Quotation expired",
  quotation_expiring: "Quotation expires soon",
  quotation_unsuccessful: "Request closed or fulfilled",
  quotations_waiting: "Quotations waiting for an answer",
  offer_received: "Offer received",
  offer_accepted: "Offer accepted",
  offer_declined: "Offer declined",
  offer_withdrawn: "Offer withdrawn",
  offer_expired: "Offer expired",
  order_created: "Order created",
  order_updated: "Order progress",
};

const inputClass =
  "h-9 w-24 rounded-lg border border-t-border bg-t-bg px-2 text-right text-sm tabular-nums focus:border-t-primary focus:outline-none";

/**
 * Quotation, offer and alert settings (`platform_settings` key "negotiation").
 * Only changed fields are sent; the server checks the result as a whole.
 */
export function NegotiationSettingsPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.admin.marketplaceSettings,
    queryFn: fetchMarketplaceSettings,
  });
  const [draft, setDraft] = useState<NegotiationSettings | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (query.data) setDraft(query.data.settings);
  }, [query.data]);

  const save = useMutation({
    mutationFn: (changes: Partial<NegotiationSettings>) => updateMarketplaceSettings(changes),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.admin.marketplaceSettings, result);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    },
  });

  const current = query.data?.settings;
  const changes: Partial<NegotiationSettings> = {};
  if (draft && current) {
    for (const key of Object.keys(draft) as (keyof NegotiationSettings)[]) {
      if (JSON.stringify(draft[key]) !== JSON.stringify(current[key])) {
        Object.assign(changes, { [key]: draft[key] });
      }
    }
  }
  const dirty = Object.keys(changes).length > 0;
  const invalid = NUMBERS.some(
    ({ key, min, max }) =>
      draft && (!Number.isInteger(draft[key]) || draft[key] < min || draft[key] > max),
  );
  const set = <K extends keyof NegotiationSettings>(key: K, value: NegotiationSettings[K]) => {
    setSaved(false);
    setDraft((before) => (before ? { ...before, [key]: value } : before));
  };
  const channels = query.data?.channels;

  return (
    <DashPanel
      title="Quotations, offers and alerts"
      className="lg:col-span-2"
      action={
        <button
          type="button"
          onClick={() => save.mutate(changes)}
          disabled={!dirty || invalid || save.isPending}
          className="ank-btn inline-flex items-center gap-1 rounded-lg bg-t-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          {save.isPending ? "Saving…" : saved ? "Saved" : "Save changes"}
        </button>
      }
    >
      {query.error && (
        <p role="alert" className="mb-3 text-sm font-semibold text-red-700">
          Settings could not be loaded: {query.error.message}
        </p>
      )}
      {save.error && (
        <p role="alert" className="mb-3 text-sm font-semibold text-red-700">
          {save.error.message}
        </p>
      )}
      {!draft ? (
        <p className="text-sm text-t-muted">Loading…</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="divide-y divide-t-border">
            {NUMBERS.map(({ key, label, unit, min, max }) => (
              <label key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <span className="text-sm">
                  <span className="block font-semibold">{label}</span>
                  <span className="text-xs text-t-muted">
                    {min}–{max} {unit}
                    {query.data &&
                      query.data.defaults[key] !== draft[key] &&
                      ` · default ${query.data.defaults[key]}`}
                  </span>
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={min}
                  max={max}
                  value={Number.isNaN(draft[key]) ? "" : draft[key]}
                  onChange={(event) => set(key, event.target.valueAsNumber)}
                  aria-invalid={
                    !Number.isInteger(draft[key]) || draft[key] < min || draft[key] > max
                  }
                  className={inputClass}
                />
              </label>
            ))}
            <label className="flex items-center justify-between gap-4 py-3">
              <span className="text-sm">
                <span className="block font-semibold">
                  Show sellers how many quotations a request has
                </span>
              </span>
              <input
                type="checkbox"
                checked={draft.showQuotationCount}
                onChange={(event) => set("showQuotationCount", event.target.checked)}
                className="h-4 w-4 accent-[var(--t-primary)]"
              />
            </label>
          </div>

          <div>
            <div className="divide-y divide-t-border">
              {(
                [
                  ["smsAlerts", "Text message alerts", "sms"],
                  ["telegramAlerts", "Telegram alerts", "telegram"],
                ] as const
              ).map(([key, label, channel]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0"
                >
                  <span className="text-sm">
                    <span className="block font-semibold">{label}</span>
                    <span className="text-xs text-t-muted">
                      {channels?.[channel]
                        ? "Traders can turn these off in their settings."
                        : "Not set up on this server: alerts are logged as skipped."}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={draft[key]}
                    onChange={(event) => set(key, event.target.checked)}
                    className="h-4 w-4 accent-[var(--t-primary)]"
                  />
                </label>
              ))}
            </div>
            <fieldset className="mt-3">
              <legend className="text-sm font-semibold">Send an alert for</legend>
              <p className="text-xs text-t-muted">Everything still shows in the app.</p>
              <div className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                {ALERT_EVENTS.map((event) => (
                  <label key={event} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={draft.alertEvents.includes(event)}
                      onChange={(change) =>
                        set(
                          "alertEvents",
                          change.target.checked
                            ? ALERT_EVENTS.filter(
                                (e) => e === event || draft.alertEvents.includes(e),
                              )
                            : draft.alertEvents.filter((e) => e !== event),
                        )
                      }
                      className="h-4 w-4 accent-[var(--t-primary)]"
                    />
                    {EVENT_LABEL[event]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      )}
    </DashPanel>
  );
}
