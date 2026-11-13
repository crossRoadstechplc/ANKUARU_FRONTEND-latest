import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  fetchAdminUsers,
  createAdminTrader,
  linkLegacyProfile,
  setLegacyClaimPhone,
  revokeStaffRole,
  setStaffRole,
  updateAdminTrader,
  type AdminUser,
  type AdminUserFilters,
  type CreateTraderInput,
} from "@/features/admin/api/admin.api";
import type { StaffRole } from "@/features/admin/lib/roles";
import { queryKeys } from "@/shared/api/query-keys";

/** Accounts matching `filters`, a page at a time. */
export function useAdminUsers(filters: AdminUserFilters, { enabled = true } = {}) {
  const query = useInfiniteQuery({
    enabled,
    queryKey: queryKeys.admin.users(filters),
    queryFn: ({ pageParam }) => fetchAdminUsers(filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  return {
    ...query,
    users: query.data?.pages.flatMap((page) => page.items) ?? [],
    totalCount: query.data?.pages[0]?.totalCount,
    totalListings: query.data?.pages[0]?.totalListings,
  };
}

export type UserChange =
  | { kind: "status"; status: AdminUser["status"] }
  | { kind: "verified"; verified: boolean }
  | { kind: "staff-role"; role: StaffRole }
  | { kind: "revoke-staff" };

/** Applies one change to an account, then refreshes every admin view. */
export function useChangeUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      user,
      change,
    }: {
      user: AdminUser;
      change: UserChange;
    }): Promise<unknown> => {
      switch (change.kind) {
        case "status":
          return updateAdminTrader(user.id, { status: change.status });
        case "verified":
          return updateAdminTrader(user.id, { verified: change.verified });
        case "staff-role":
          return setStaffRole({ user_id: user.id }, change.role);
        case "revoke-staff":
          return revokeStaffRole(user.id);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}

/** "Add staff member" by email, for an account that is not on screen. */
export function useAddStaffByEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, role }: { email: string; role: StaffRole }) =>
      setStaffRole({ email }, role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}

/** Creates a trader account, then refreshes the admin account lists and totals. */
export function useCreateAdminTrader() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTraderInput) => createAdminTrader(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
    },
  });
}

export type ProfileClaim = { kind: "phone"; phone: string } | { kind: "link"; email: string };

/** Lets an imported profile be claimed: by a new phone number, or by linking an account. */
export function useClaimProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ user, claim }: { user: AdminUser; claim: ProfileClaim }) =>
      claim.kind === "phone"
        ? { kind: "phone" as const, ...(await setLegacyClaimPhone(user.id, claim.phone)) }
        : { kind: "link" as const, ...(await linkLegacyProfile(user.id, claim.email)) },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview });
    },
  });
}

/** How many accounts match, from the first page: "25+" when there are more. */
export function useAccountCount(filters: AdminUserFilters, { enabled = true } = {}) {
  const { users, hasNextPage, isPending } = useAdminUsers(filters, { enabled });
  if (isPending) return undefined;
  return hasNextPage ? `${users.length}+` : users.length;
}
