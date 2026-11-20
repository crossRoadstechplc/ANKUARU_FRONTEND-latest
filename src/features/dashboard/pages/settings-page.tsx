import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import type { UserPreferences } from "@/features/dashboard/api/preferences.api";
import { usePreferences, useUpdatePreferences } from "@/features/dashboard/hooks/use-preferences";

type NotificationKey = "notify_inquiries" | "notify_listing_updates" | "notify_market_news";

const notifications: [NotificationKey, string, string][] = [
  ["notify_inquiries", "Inquiry alerts", "New messages about your listings"],
  ["notify_listing_updates", "Listing updates", "Expiry and status reminders"],
  ["notify_market_news", "Market news", "Weekly commodity highlights"],
];

const selectClass =
  "mt-1 w-full rounded-xl border border-t-border bg-t-bg px-3 py-2.5 disabled:opacity-60";

export function SettingsPage() {
  const { preferences, isPending, error } = usePreferences();
  const update = useUpdatePreferences();
  const disabled = !preferences;
  const save = (changes: Partial<UserPreferences>) => update.mutate(changes);

  return (
    <>
      <PageHeader title="Settings" subtitle={undefined} />
      {error || update.error ? (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {(update.error ?? error)?.message}
        </p>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2" aria-busy={isPending}>
        <DashPanel title="Notifications">
          <div className="divide-y divide-t-border">
            {notifications.map(([key, title, detail]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-1 block text-xs text-t-muted">{detail}</span>
                </span>
                <input
                  type="checkbox"
                  checked={preferences?.[key] ?? false}
                  disabled={disabled}
                  onChange={(event) => save({ [key]: event.target.checked })}
                  className="h-4 w-4 accent-[var(--t-primary)]"
                />
              </label>
            ))}
          </div>
        </DashPanel>
        <DashPanel title="Language and currency">
          <div className="grid gap-4">
            <label className="text-sm font-medium">
              Language
              <select
                className={selectClass}
                value={preferences?.language ?? "en"}
                disabled={disabled}
                onChange={(event) =>
                  save({ language: event.target.value as UserPreferences["language"] })
                }
              >
                <option value="en">English</option>
                <option value="am">Amharic</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Currency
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
