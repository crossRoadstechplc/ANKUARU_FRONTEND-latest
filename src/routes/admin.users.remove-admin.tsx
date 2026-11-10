import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/users/remove-admin")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/users" });
  },
});
