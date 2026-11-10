import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchRoles, updateRolePermissions } from "@/features/admin/api/admin.api";
import type { Permission, StaffRole } from "@/features/admin/lib/roles";
import { queryKeys } from "@/shared/api/query-keys";

/** Staff roles with their permissions and member counts. */
export function useRoles() {
  return useQuery({ queryKey: queryKeys.admin.roles, queryFn: fetchRoles });
}

/** Saves one role's permissions, then refreshes roles and everyone's access. */
export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ role, permissions }: { role: StaffRole; permissions: Permission[] }) =>
      updateRolePermissions(role, permissions),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}
