import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import type { UserPreferences } from "@/features/dashboard/api/preferences.api";
import { usePreferences, useUpdatePreferences } from "@/features/dashboard/hooks/use-preferences";
import { LANGUAGES, useLanguage, type MessageKey } from "@/shared/i18n/use-language";

type NotificationKey =
  | "notify_inquiries"
  | "notify_listing_updates"
  | "notify_market_news"
  | "alert_sms"
  | "alert_telegram";

const notifications: [NotificationKey, MessageKey, MessageKey][] = [
  ["notify_inquiries", "set.notify.inquiries", "set.notify.inquiriesText"],
  ["notify_listing_updates", "set.notify.updates", "set.notify.updatesText"],
  ["notify_market_news", "set.notify.news", "set.notify.newsText"],
  ["alert_sms", "set.alert.sms", "set.alert.smsText"],
  ["alert_telegram", "set.alert.telegram", "set.alert.telegramText"],
];

const selectClass =
  "mt-1 w-full rounded-xl border border-t-border bg-t-bg px-3 py-2.5 disabled:opacity-60";

export function SettingsPage() {
  const { preferences, isPending, error } = usePreferences();
  const update = useUpdatePreferences();
  const disabled = !preferences;
  const save = (changes: Partial<UserPreferences>) => update.mutate(changes);
  const { language, setLanguage, t, tx } = useLanguage();

  return (
    <>
      <PageHeader title={t("dash.nav.settings")} subtitle={undefined} />
      {error || update.error ? (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {tx((update.error ?? error)?.message ?? "")}
        </p>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2" aria-busy={isPending}>
        <DashPanel title={t("dash.notifications")}>
          <div className="divide-y divide-t-border">
            {notifications.map(([key, title, detail]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <span>
                  <span className="block text-sm font-semibold">{t(title)}</span>
                  <span className="mt-1 block text-xs text-t-muted">{t(detail)}</span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences?.[key] ?? false}
                  disabled={disabled}
                  onChange={(event) => save({ [key]: event.target.checked })}
                  className="h-4 w-4 shrink-0 accent-[var(--t-primary)]"
                />
              </label>
            ))}
          </div>
        </DashPanel>
        <DashPanel title={t("set.languageCurrency")}>
          <div className="grid gap-4">
            <label className="text-sm font-medium">
              {t("set.language")}
              {/* The interface language: applies at once, and is kept with the account. */}
              <select
                className={selectClass}
                value={language}
                onChange={(event) => {
                  const next = event.target.value as UserPreferences["language"];
                  setLanguage(next);
                  if (preferences) save({ language: next });
                }}
              >
                {LANGUAGES.map((option) => (
                  <option key={option.id} value={option.id} lang={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs font-normal text-t-muted">
                {t("set.languageHint")}
              </span>
            </label>
            <label className="text-sm font-medium">
              {t("edl.currency")}
              <select
                className={selectClass}
                value={preferences?.currency ?? "USD"}
                disabled={disabled}
                onChange={(event) =>
                  save({ currency: event.target.value as UserPreferences["currency"] })
                }
              >
                <option value="USD">USD</option>
                <option value="ETB">ETB</option>
              </select>
            </label>
          </div>
        </DashPanel>
      </div>
    </>
  );
}
