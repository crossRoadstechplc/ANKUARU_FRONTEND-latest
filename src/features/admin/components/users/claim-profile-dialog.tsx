import { Mail, Phone } from "lucide-react";
import { useState } from "react";

import type { AdminUser } from "@/features/admin/api/admin.api";
import { useClaimProfile, type ProfileClaim } from "@/features/admin/hooks/use-admin-users";
import { AuthField } from "@/features/auth/components/auth-field";
import { FormAlert } from "@/features/auth/components/form-alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { useLanguage } from "@/shared/i18n/use-language";

export type ClaimMode = ProfileClaim["kind"];

const COPY = {
  phone: {
    title: "adm.setClaimPhone",
    label: "auth.phoneNumber",
    placeholder: "auth.phonePlaceholder",
    action: "adm.saveClaimPhone",
  },
  link: {
    title: "adm.linkToAnExistingAccount",
    label: "adm.accountEmail",
    placeholder: "trader@company.com",
    action: "adm.linkAndMoveListings",
  },
} as const;

/** Unblocks an imported profile for self-service claiming, or merges it into an account. */
export function ClaimProfileDialog({
  user,
  mode,
  onClose,
  onDone,
}: {
  user: AdminUser;
  mode: ClaimMode | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const { t, tx } = useLanguage();
  const [value, setValue] = useState("");
  const claim = useClaimProfile();
  const raw = mode ? COPY[mode] : null;
  const copy = raw
    ? {
        title: tx(raw.title),
        label: tx(raw.label),
        placeholder: tx(raw.placeholder),
        action: tx(raw.action),
      }
    : null;

  const close = () => {
    setValue("");
    claim.reset();
    onClose();
  };

  const submit = async () => {
    if (!mode || !value.trim()) return;
    const request: ProfileClaim =
      mode === "phone"
        ? { kind: "phone", phone: value.trim() }
        : { kind: "link", email: value.trim() };
    const result = await claim.mutateAsync({ user, claim: request }).catch(() => null);
    if (!result) return;
    onDone(
      result.kind === "phone"
        ? t("adm.canNowBeClaimed", { name: user.display_name, phone: result.claim_phone }) +
            (result.status === "Active"
              ? ""
              : t("adm.restoreTheProfileFirstOr"))
        : t("adm.nowLinked", { name: user.display_name, account: result.user.email ?? t("adm.theAccount"), count: result.moved_listings, s: result.moved_listings === 1 ? "" : "s" }),
    );
    close();
  };

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        aria-describedby={undefined}
        className="theme-digital admin-console max-w-lg rounded-2xl border-t-border bg-t-surface text-t-ink"
      >
        <DialogHeader>
          <DialogTitle>
            {copy?.title} · {user.display_name}
          </DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          {mode === "phone" && user.claim_phone && (
            <p className="text-sm text-t-muted">
              Current claim phone: <span className="font-mono">{user.claim_phone}</span>
            </p>
          )}
          <AuthField
            label={copy?.label ?? ""}
            icon={mode === "link" ? Mail : Phone}
            type={mode === "link" ? "email" : "tel"}
            autoComplete="off"
            placeholder={copy?.placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <FormAlert message={claim.error?.message ?? ""} />
          <button
            type="submit"
            disabled={claim.isPending || !value.trim()}
            className="ank-btn h-11 w-full rounded-xl bg-t-cta text-sm font-bold text-white disabled:opacity-60"
          >
            {claim.isPending ? t("common.saving") : copy?.action}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
