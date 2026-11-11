import { createFileRoute } from "@tanstack/react-router";

import { UnclaimedProfilesPage } from "@/features/admin/pages/admin-users-page";
import { validateUsersSearch } from "@/features/admin/schemas/users.schema";
import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/users/unclaimed")({
  validateSearch: validateUsersSearch,
  head: () => pageHead({ ...adminMeta.users, title: "Unclaimed profiles · ANKUARU Admin" }),
  pendingComponent: DashboardContentSkeleton,
  component: UnclaimedProfilesPage,
});
