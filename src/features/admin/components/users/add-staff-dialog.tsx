import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, UserPlus } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { useAddStaffByEmail } from "@/features/admin/hooks/use-admin-users";
import {
  STAFF_ROLE_DESCRIPTIONS,
  STAFF_ROLE_LABELS,
  STAFF_ROLES,
  type StaffRole,
} from "@/features/admin/lib/roles";
import { addStaffSchema, type AddStaffValues } from "@/features/admin/schemas/users.schema";
import { AuthField } from "@/features/auth/components/auth-field";
import { FormAlert } from "@/features/auth/components/form-alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";

/** Gives an existing account a staff role by its email address. */
export function AddStaffDialog({ onAdded }: { onAdded: (name: string, role: StaffRole) => void }) {
  const [open, setOpen] = useState(false);
  const add = useAddStaffByEmail();
  const form = useForm<AddStaffValues>({
    resolver: zodResolver(addStaffSchema),
    defaultValues: { email: "", role: "moderator" },
  });
  const role = form.watch("role");
  const roleId = useId();

  const submit = form.handleSubmit(async (values) => {
    const user = await add.mutateAsync(values).catch(() => null);
    if (!user) return;
    onAdded(user.display_name, values.role);
    form.reset();
    setOpen(false);
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) add.reset();
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="ank-btn inline-flex h-10 items-center gap-1.5 rounded-xl bg-t-primary px-4 text-sm font-semibold text-white"
        >
          <UserPlus className="h-4 w-4" aria-hidden /> Add team member
        </button>
      </DialogTrigger>
      <DialogContent className="theme-digital admin-console max-w-sm rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader>
          <DialogTitle>Add a staff member</DialogTitle>
          <DialogDescription className="text-t-muted">
            The person must already have an ANKUARU account. They keep their own password.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" noValidate onSubmit={(event) => void submit(event)}>
          <AuthField
            label="Account email"
            icon={Mail}
            type="email"
            autoComplete="off"
            placeholder="colleague@company.com"
            error={form.formState.errors.email?.message}
            {...form.register("email")}
          />
          <div>
            <label htmlFor={roleId} className="mb-1.5 block text-sm font-semibold">
              Staff role
            </label>
            <select
              id={roleId}
              aria-describedby={`${roleId}-hint`}
              {...form.register("role")}
              className="h-11 w-full rounded-xl border border-t-border bg-t-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-t-primary"
            >
              {STAFF_ROLES.map((option) => (
                <option key={option} value={option}>
                  {STAFF_ROLE_LABELS[option]}
                </option>
              ))}
            </select>
            <p id={`${roleId}-hint`} className="mt-1.5 text-xs text-t-muted">
              {STAFF_ROLE_DESCRIPTIONS[role]}
            </p>
          </div>
          <FormAlert message={add.error?.message ?? ""} />
          <button
            type="submit"
            disabled={add.isPending}
            className="ank-btn h-11 w-full rounded-xl bg-t-cta text-sm font-bold text-white disabled:opacity-60"
          >
            {add.isPending ? "Adding…" : `Add as ${STAFF_ROLE_LABELS[role]}`}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
