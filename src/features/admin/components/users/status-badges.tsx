import { ShieldCheck } from "lucide-react";

import type { AdminUser } from "@/features/admin/api/admin.api";
import { isStaffRole, STAFF_ROLE_LABELS } from "@/features/admin/lib/roles";
import { cn } from "@/shared/lib/utils";

/** An account status as a small tag, like the rest of the admin tables. */
export function StatusPill({ status }: { status: AdminUser["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded border px-2 py-px text-xs leading-5",
        status === "Active" && "border-t-success/30 bg-t-success/10 text-t-success",
        status === "Pending" && "border-amber-200 bg-amber-50 text-amber-800",
        status === "Suspended" && "border-red-200 bg-red-50 text-red-700",
      )}
    >
      {status}
    </span>
  );
}

/** The staff role of an account; nothing for regular trader accounts. */
export function StaffRoleBadge({ role }: { role: AdminUser["account_role"] }) {
  if (!isStaffRole(role)) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-px text-[11px] font-medium leading-4",
        role === "super_admin"
          ? "border-t-primary bg-t-primary text-[var(--t-on-primary)]"
          : "border-t-primary/25 bg-t-primary/5 text-t-primary",
      )}
    >
      <ShieldCheck className="h-3 w-3" aria-hidden /> {STAFF_ROLE_LABELS[role]}
    </span>
  );
}
