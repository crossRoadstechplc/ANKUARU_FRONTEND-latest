import { useQuery } from "@tanstack/react-query";

import { fetchAdminAccess } from "@/features/admin/api/admin.api";
import type { Permission } from "@/features/admin/lib/roles";
import { useSession } from "@/features/auth/hooks/use-session";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * What the signed-in staff member may do, from the API. Permissions can
 * change while they work (a super admin edits the role), so it refreshes on
 * focus. While loading, `can` answers false: hide first, show once known.
 */
export function useAdminAccess() {
  const { status, user } = useSession();
  const query = useQuery({
    queryKey: [...queryKeys.admin.access, user?.id],
    queryFn: fetchAdminAccess,
    enabled: status === "signed-in",
    staleTime: 30_000,
  });
  const permissions = query.data?.permissions;
  return {
    ...query,
    role: query.data?.role,
    permissions: permissions ?? [],
    loaded: permissions !== undefined,
    can: (permission: Permission) => permissions?.includes(permission) ?? false,
  };
}
