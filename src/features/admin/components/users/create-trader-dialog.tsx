import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Phone, UserPlus, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useCreateAdminTrader } from "@/features/admin/hooks/use-admin-users";
import {
  createTraderSchema,
  type CreateTraderFormValues,
  type CreateTraderValues,
} from "@/features/admin/schemas/users.schema";
import { AuthField } from "@/features/auth/components/auth-field";
import { FormAlert } from "@/features/auth/components/form-alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Registers an active trader account from the admin console. Like a self
 * sign-up it is phone-only: the trader signs in with an SMS code to that number
 * and then chooses a PIN.
 */
export function CreateTraderDialog({ onCreated }: { onCreated: (name: string) => void }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const create = useCreateAdminTrader();
  const form = useForm<CreateTraderFormValues, unknown, CreateTraderValues>({
    resolver: zodResolver(createTraderSchema),
    defaultValues: { display_name: "", phone: "", city: "", role: "both" },
  });

  const submit = form.handleSubmit(async (values) => {
    const user = await create.mutateAsync(values).catch(() => null);
    if (!user) return;
    onCreated(user.display_name);
    form.reset();
    setOpen(false);
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          create.reset();
          form.reset();
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="ank-btn inline-flex h-10 items-center gap-1.5 rounded-xl bg-t-primary px-4 text-sm font-semibold text-white"
        >
          <UserPlus className="h-4 w-4" aria-hidden /> Register user
        </button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="theme-digital admin-console max-w-lg rounded-2xl border-t-border bg-t-surface text-t-ink"
      >
        <DialogHeader>
          <DialogTitle>{t("adm.registerAUser")}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" noValidate onSubmit={(event) => void submit(event)}>
          <AuthField
            label={t("adm.nameOrBusinessName")}
            icon={UserRound}
            type="text"
            autoComplete="name"
            maxLength={100}
            placeholder={t("adm.traderOrBusinessName")}
            error={form.formState.errors.display_name?.message}
            {...form.register("display_name")}
          />
          <AuthField
            label={t("auth.phoneNumber")}
            icon={Phone}
            type="tel"
            autoComplete="tel"
            placeholder={t("auth.phonePlaceholder")}
            error={form.formState.errors.phone?.message}
            {...form.register("phone")}
          />
          <AuthField
            label={t("adm.cityOptional")}
            icon={MapPin}
            type="text"
            autoComplete="address-level2"
            maxLength={100}
            placeholder={t("adm.eGAddisAbaba")}
            error={form.formState.errors.city?.message}
            {...form.register("city")}
          />
          <label className="block text-sm font-medium text-t-ink">
            {t("prof.tradingRole")}
            <select
              className="mt-1.5 h-11 w-full rounded-lg border border-t-border bg-t-surface px-3 text-sm outline-none focus:border-t-primary focus:ring-4 focus:ring-t-primary/10"
              {...form.register("role")}
            >
              <option value="both">{t("common.both")}</option>
              <option value="buyer">{t("common.buyer")}</option>
              <option value="seller">{t("common.seller")}</option>
            </select>
          </label>
          <p className="text-xs text-t-muted">
            {t("adm.traderSignsInWith")}
          </p>
          <FormAlert message={create.error?.message ?? ""} />
          <button
            type="submit"
            disabled={create.isPending}
            className="ank-btn h-11 w-full rounded-xl bg-t-cta text-sm font-bold text-white disabled:opacity-60"
          >
            {create.isPending ? t("adm.registering") : t("adm.createUserAccount")}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
