import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import type { AdminUserFilters } from "@/features/admin/api/admin.api";
import { toolbarSelectClass } from "@/features/admin/components/tables/admin-data-table";
import { STAFF_ROLE_LABELS, STAFF_ROLES } from "@/features/admin/lib/roles";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Search by name or email, and filter by access and status. The filters live
 * in the URL and run on the server; this sits in the users table's toolbar.
 */
export function UsersToolbar({
  filters,
  onChange,
}: {
  filters: AdminUserFilters;
  onChange: (filters: AdminUserFilters) => void;
}) {
  const { t } = useLanguage();
  const [text, setText] = useState(filters.q ?? "");

  // Search as the admin types, without a request per keystroke.
  useEffect(() => {
    const query = text.trim() || undefined;
    if (query === filters.q) return undefined;
    const timer = window.setTimeout(() => onChange({ ...filters, q: query }), 300);
    return () => window.clearTimeout(timer);
  }, [text, filters, onChange]);

  return (
    <>
      <div className="flex h-8 w-full min-w-48 overflow-hidden rounded-md border border-t-border transition-colors focus-within:border-t-primary focus-within:ring-2 focus-within:ring-t-primary/20 hover:border-t-primary/60 sm:w-64">
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("adm.searchNameOrEmail")}
          aria-label={t("adm.searchUsers")}
          className="min-w-0 flex-1 bg-t-surface px-2.5 text-sm text-t-ink outline-none placeholder:text-t-muted/80"
        />
        <span
          aria-hidden
          className="grid w-8 place-items-center border-l border-t-border bg-t-surface text-t-ink/70"
        >
          <Search className="h-4 w-4" />
        </span>
      </div>
      <select
        aria-label={t("adm.accountType")}
        className={toolbarSelectClass}
        value={filters.account_role ?? ""}
        onChange={(event) =>
          onChange({
            ...filters,
            account_role: (event.target.value || undefined) as AdminUserFilters["account_role"],
          })
        }
      >
        <option value="">{t("adm.allUsersAndProfiles")}</option>
        <option value="user">{t("adm.traders")}</option>
        <option value="staff">{t("adm.allStaff")}</option>
        {STAFF_ROLES.map((role) => (
          <option key={role} value={role}>
            {STAFF_ROLE_LABELS[role]}
          </option>
        ))}
      </select>
      <select
        aria-label={t("adm.accountStatus")}
        className={toolbarSelectClass}
        value={filters.status ?? ""}
        onChange={(event) =>
          onChange({
            ...filters,
            status: (event.target.value || undefined) as AdminUserFilters["status"],
          })
        }
      >
        <option value="">{t("inq.allStatuses")}</option>
        <option value="Active">{t("common.active")}</option>
        <option value="Pending">{t("common.pending")}</option>
        <option value="Suspended">{t("common.suspended")}</option>
      </select>
      {(filters.q || filters.account_role || filters.status) && (
        <button
          type="button"
          data-compact
          onClick={() => {
            setText("");
            onChange({});
          }}
          className="inline-flex h-8 items-center gap-1 px-1 text-sm text-t-primary hover:text-t-primary/75"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
          {t("browse.clearFilters")}
        </button>
      )}
    </>
  );
}
