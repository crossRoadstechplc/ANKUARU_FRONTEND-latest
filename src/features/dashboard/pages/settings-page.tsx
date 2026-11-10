import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";

const preferences = [
  ["Inquiry alerts", "New messages about your listings"],
  ["Listing updates", "Expiry and status reminders"],
  ["Market news", "Weekly commodity highlights"],
];

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" subtitle="How the workspace keeps you informed." />
      <div className="grid gap-5 lg:grid-cols-2">
        <DashPanel title="Notifications">
          <div className="divide-y divide-t-border">
            {preferences.map(([title, detail], index) => (
              <label
                key={title}
                className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-1 block text-xs text-t-muted">{detail}</span>
                </span>
                <input
                  type="checkbox"
                  defaultChecked={index < 2}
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
              <select className="mt-1 w-full rounded-xl border border-t-border bg-t-bg px-3 py-2.5">
                <option>English</option>
                <option>Amharic</option>
              </select>
            </label>
            <label className="text-sm font-medium">
              Currency
              <select className="mt-1 w-full rounded-xl border border-t-border bg-t-bg px-3 py-2.5">
                <option>USD</option>
                <option>ETB</option>
              </select>
            </label>
          </div>
        </DashPanel>
      </div>
    </>
  );
}
