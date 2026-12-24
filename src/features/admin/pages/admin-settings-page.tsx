import { Check } from "lucide-react";
import { useEffect, useState } from "react";

import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { fetchAdminSettings, updateAdminSetting } from "@/features/admin/api/admin.api";
import { NegotiationSettingsPanel } from "@/features/admin/components/negotiation-settings-panel";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";

const settings = [
  ["Trader review", "Review new verification requests"],
  ["Listing approval", "Staff approve every buy and sell post before it goes live"],
  ["Inquiry alerts", "Notify admins about unusual activity"],
] as const;

export function AdminSettingsPage() {
  const [enabled, setEnabled] = useState(() =>
    Object.fromEntries(settings.map(([title]) => [title, true])),
  );
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState("");
  // Values this page has no switch for are sent back as loaded, never reset.
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [dailySummary, setDailySummary] = useState(true);
  const canChangeSensitive = useAdminAccess().can("settings.sensitive");

  useEffect(() => {
    let active = true;
    void fetchAdminSettings()
      .then((items) => {
        if (!active) return;
        const marketplace = items.find((item) => item.setting_key === "marketplace")?.setting_value;
        const notifications = items.find(
          (item) => item.setting_key === "notifications",
        )?.setting_value;
        setMaintenanceMode(marketplace?.["maintenanceMode"] === true);
        setDailySummary(notifications?.["dailySummary"] ?? true);
        setEnabled({
          "Trader review": marketplace?.["telegramImportsRequireReview"] ?? true,
          "Listing approval": marketplace?.["autoPublishVerified"] === false,
          "Inquiry alerts": notifications?.["emailAlerts"] ?? true,
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const save = () => {
    setSaving(true);
    setSaved(false);
    setFailed("");
    void Promise.all([
      updateAdminSetting("marketplace", {
        maintenanceMode,
        autoPublishVerified: !enabled["Listing approval"],
        telegramImportsRequireReview: enabled["Trader review"],
      }),
      updateAdminSetting("notifications", {
        emailAlerts: enabled["Inquiry alerts"],
        dailySummary,
      }),
    ])
      .then(() => setSaved(true))
      .catch((error: unknown) =>
        setFailed(error instanceof Error ? error.message : "Settings could not be saved."),
      )
      .finally(() => {
        setSaving(false);
        window.setTimeout(() => setSaved(false), 2500);
      });
  };

  return (
    <>
      <AdminPageHeader title="Settings" />
      <div className="grid gap-5 lg:grid-cols-2">
        <DashPanel
          title="Marketplace settings"
          action={
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="ank-btn inline-flex items-center gap-1 rounded-lg bg-t-primary px-3 py-2 text-xs font-semibold text-white"
            >
              <Check className="h-3.5 w-3.5" />{" "}
              {saving ? "Saving…" : saved ? "Saved" : "Save changes"}
            </button>
          }
        >
          {failed && (
            <p role="alert" className="mb-3 text-sm font-semibold text-red-700">
              {failed}
            </p>
          )}
          <div className="divide-y divide-t-border">
            <label className="flex items-center justify-between gap-4 pb-4">
              <span>
                <span className="block text-sm font-semibold">Maintenance mode</span>
                <span className="mt-1 block text-xs text-t-muted">
                  {canChangeSensitive
                    ? "Marks the marketplace as under maintenance (stored setting)."
                    : "Only a super admin can change this."}
                </span>
              </span>
              <input
                type="checkbox"
                checked={maintenanceMode}
                disabled={!canChangeSensitive}
                onChange={(event) => {
                  setMaintenanceMode(event.target.checked);
                  setSaved(false);
                }}
                className="h-4 w-4 accent-[var(--t-primary)] disabled:opacity-50"
              />
            </label>
            {settings.map(([title, detail]) => (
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
                  checked={enabled[title]}
                  onChange={(event) => {
                    setEnabled((current) => ({ ...current, [title]: event.target.checked }));
                    setSaved(false);
                  }}
                  className="h-4 w-4 accent-[var(--t-primary)]"
                />
              </label>
            ))}
          </div>
        </DashPanel>
        <NegotiationSettingsPanel />
        <DashPanel title="Categories">
          <div className="flex flex-wrap gap-2">
            {["Coffee", "Oil seeds", "Pulses", "Spices", "Grains"].map((category) => (
              <span
                key={category}
                className="rounded-full border border-t-border px-3 py-2 text-sm"
              >
                {category}
              </span>
            ))}
          </div>
        </DashPanel>
      </div>
    </>
  );
}
