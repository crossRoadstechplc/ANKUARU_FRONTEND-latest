import { Mail, Phone } from "lucide-react";
import { useState } from "react";

import type { AdminUser } from "@/features/admin/api/admin.api";
import { useClaimProfile, type ProfileClaim } from "@/features/admin/hooks/use-admin-users";
import { AuthField } from "@/features/auth/components/auth-field";
import { FormAlert } from "@/features/auth/components/form-alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

export type ClaimMode = ProfileClaim["kind"];

const COPY = {
  phone: {
    title: "Set claim phone",
    description:
      "The trader claims this profile by registering with this number and confirming the code sent to it.",
    label: "Phone number",
    placeholder: "+251 9… or 09…",
    action: "Save claim phone",
  },
  link: {
    title: "Link to an existing account",
    description:
      "Moves this profile's listings and inquiries into the account and removes the imported profile. This cannot be undone.",
    label: "Account email",
    placeholder: "trader@company.com",
    action: "Link and move listings",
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
  const [value, setValue] = useState("");
  const claim = useClaimProfile();
  const copy = mode ? COPY[mode] : null;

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
        ? `${user.display_name} can now be claimed by registering with ${result.claim_phone}.` +
            (result.status === "Active"
              ? ""
              : " Restore the profile first, or the claim will be refused.")
        : `${user.display_name} is now linked to ${result.user.email ?? "the account"}; ${result.moved_listings} listing${result.moved_listings === 1 ? "" : "s"} moved.`,
    );
    close();
  };

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="theme-digital admin-console max-w-lg rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader>
          <DialogTitle>
            {copy?.title} · {user.display_name}
          </DialogTitle>
          <DialogDescription className="text-t-muted">{copy?.description}</DialogDescription>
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
            {claim.isPending ? "Saving…" : copy?.action}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
