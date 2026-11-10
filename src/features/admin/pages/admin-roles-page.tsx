import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";

import type { PermissionInfo, RoleSummary } from "@/features/admin/api/admin.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { AdminDataTable } from "@/features/admin/components/tables/admin-data-table";
import { AddStaffDialog } from "@/features/admin/components/users/add-staff-dialog";
import { useRoles, useUpdateRolePermissions } from "@/features/admin/hooks/use-roles";
import { STAFF_ROLE_LABELS, type Permission, type StaffRole } from "@/features/admin/lib/roles";
import { FormAlert } from "@/features/auth/components/form-alert";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { cn } from "@/shared/lib/utils";

type Drafts = Partial<Record<StaffRole, Permission[]>>;

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));
const permissionColumn = createColumnHelper<PermissionInfo>();

/** Lets super admins manage staff access from one permissions table. */
export function AdminRolesPage() {
  const roles = useRoles();
  const [notice, setNotice] = useState("");

  return (
    <>
      <AdminPageHeader
        title="Roles & permissions"
        actions={
          <AddStaffDialog
            onAdded={(name, role) => setNotice(`${name} is now a ${STAFF_ROLE_LABELS[role]}.`)}
          />
        }
      />
      <p
        role="status"
        aria-live="polite"
        className="mb-4 text-sm font-semibold text-t-success empty:hidden"
      >
        {notice}
      </p>
      {roles.isError && <FormAlert message={`Roles could not be loaded: ${roles.error.message}`} />}
      {roles.isPending ? (
        <TableRowsSkeleton rows={6} label="Loading roles" />
      ) : (
        roles.data && (
          <PermissionMatrix
            roles={roles.data.roles}
            permissions={roles.data.permissions}
            onSaved={setNotice}
          />
        )
      )}
    </>
  );
}

function PermissionMatrix({
  roles,
  permissions,
  onSaved,
}: {
  roles: RoleSummary[];
  permissions: PermissionInfo[];
  onSaved: (message: string) => void;
}) {
  const update = useUpdateRolePermissions();
  const [drafts, setDrafts] = useState<Drafts>({});
  const [saving, setSaving] = useState(false);
  const current = (role: RoleSummary) => drafts[role.role] ?? role.permissions;
  const changed = roles.filter(
    (role) => drafts[role.role] && !sameSet(drafts[role.role]!, role.permissions),
  );

  const toggle = (role: RoleSummary, permission: Permission) => {
    const now = current(role);
    setDrafts({
      ...drafts,
      [role.role]: now.includes(permission)
        ? now.filter((item) => item !== permission)
        : [...now, permission],
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      for (const role of changed) {
        await update.mutateAsync({ role: role.role, permissions: drafts[role.role]! });
      }
      setDrafts({});
      onSaved(`Saved permissions for ${changed.map((role) => role.label).join(", ")}.`);
    } catch {
      // The error shows below the table; unsaved drafts stay for another try.
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    permissionColumn.accessor("label", {
      header: "Permission",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-t-ink">{row.original.label}</p>
          <p className="text-xs text-t-muted">{row.original.description}</p>
          <span className="mt-1 inline-block text-[10px] font-semibold uppercase tracking-wide text-t-primary">
            {row.original.group}
          </span>
        </div>
      ),
    }),
    ...roles.map((role) =>
      permissionColumn.display({
        id: role.role,
        header: role.label,
        enableSorting: false,
        cell: ({ row }) => {
          const permission = row.original;
          const locked = !role.configurable || permission.reserved;
          const checked = current(role).includes(permission.key);
          const dirty =
            !!drafts[role.role] && checked !== role.permissions.includes(permission.key);
          return (
            <div className={cn("text-center", dirty && "rounded-md bg-t-cta/10 p-1")}>
              <input
                type="checkbox"
                checked={checked}
                disabled={locked || saving}
                onChange={() => toggle(role, permission.key)}
                aria-label={`${role.label}: ${permission.label}`}
                title={
                  !role.configurable
                    ? "Super admins always hold every permission"
                    : permission.reserved
                      ? "Only super admins hold this permission"
                      : undefined
                }
                className="h-4 w-4 accent-[var(--t-primary)] disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          );
        },
      }),
    ),
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-t-border bg-t-surface">
      <AdminDataTable
        ariaLabel="Permissions by staff role"
        className="rounded-none border-0 shadow-none"
        columns={columns}
        data={permissions}
        getRowId={(permission) => permission.key}
        minWidth="720px"
        emptyMessage="No permissions are available."
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-t-border px-5 py-3">
        <p className="text-xs text-t-muted">
          {changed.length
            ? `Unsaved changes: ${changed.map((role) => role.label).join(", ")}`
            : "Super admin access is fixed, so the platform can never be locked out."}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!changed.length || saving}
            onClick={() => {
              setDrafts({});
              update.reset();
            }}
            className="h-9 rounded-lg border border-t-border px-3 text-sm font-medium disabled:opacity-50"
          >
            Discard
          </button>
          <button
            type="button"
            disabled={!changed.length || saving}
            onClick={() => void save()}
            className="h-9 rounded-lg bg-t-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
      {update.error && (
        <div className="px-5 pb-4">
          <FormAlert message={update.error.message} />
        </div>
      )}
    </div>
  );
}
