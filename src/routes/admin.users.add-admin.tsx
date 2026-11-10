import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/users/add-admin")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/users" });
  },
});
