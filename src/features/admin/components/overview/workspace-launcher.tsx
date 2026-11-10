import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";

import { findNavItem, QUICK_ACTIONS } from "@/features/admin/components/shell/admin-nav";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import { useHydrated } from "@/shared/lib/persisted-store";

/** Frequent tasks and recently opened pages, one click away from the dashboard. */
export function WorkspaceLauncher() {
  useHydrated(useAdminUiStore);
  const { can, permissions } = useAdminAccess();
  const recent = useAdminUiStore((state) => state.recent)
    .flatMap((path) => findNavItem(path) ?? [])
    .filter(({ item }) => permissions.includes(item.permission))
    .slice(0, 5);
  const actions = QUICK_ACTIONS.filter((action) => can(action.permission));
  if (actions.length === 0 && recent.length === 0) return null;

  return (
    <section aria-label="Shortcuts" className="mb-7 grid gap-5 xl:grid-cols-[3fr_2fr]">
      {actions.length > 0 && (
        <div className="rounded-2xl border border-t-border bg-t-surface p-5">
          <h2 className="px-1 pb-3 text-sm font-semibold text-t-ink">Quick actions</h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {actions.map(({ label, to, icon: Icon }) => (
              <li key={label}>
                <Link
                  to={to}
                  className="flex min-h-12 items-center gap-2.5 rounded-xl border border-t-border px-3 text-sm font-medium text-t-ink transition-colors hover:border-t-primary/40 hover:bg-t-primary/5 hover:text-t-primary"
                >
                  <Icon className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="rounded-2xl border border-t-border bg-t-surface p-5">
        <h2 className="px-1 pb-3 text-sm font-semibold text-t-ink">Recently opened</h2>
        {recent.length === 0 ? (
          <p className="px-1 py-3 text-sm leading-6 text-t-muted">
            Pages you open appear here. Press Ctrl K to jump anywhere.
          </p>
        ) : (
          <ul className="space-y-1">
            {recent.map(({ group, item }) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-sm text-t-ink hover:bg-t-bg"
                >
                  <Clock className="h-3.5 w-3.5 shrink-0 text-t-muted" aria-hidden />
                  <span className="truncate">{item.label}</span>
                  <span className="ml-auto truncate pl-2 text-xs text-t-muted">{group.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
