import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, KeyRound, Lock, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  fetchMyResourceEmail,
  requestResourceAccess,
  type PublicResource,
} from "@/features/admin/api/content.api";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { useSession } from "@/features/auth/hooks/use-session";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

const MIN_REASON = 10;
const MAX_REASON = 500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const pill = (size: "sm" | "lg") =>
  cn(
    "relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
    size === "lg" ? "h-11 px-5 text-sm" : "px-3.5 py-1.5 text-xs @lg:text-sm",
  );

/** "Restricted" with who provides it, under a resource's title. */
export function ResourceProvider({ resource }: { resource: PublicResource }) {
  const { t } = useLanguage();
  if (!resource.provider && resource.access !== "restricted" && resource.locked) return null;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-t-muted">
      {resource.provider && (
        <span>{t("res.providedBy", { provider: resource.provider })}</span>
      )}
      {(resource.access === "restricted" || !resource.locked) && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
          <Lock className="size-3" aria-hidden />
          {t(resource.locked ? "res.restricted" : "res.accessGranted")}
        </span>
      )}
    </p>
  );
}

/**
 * In place of a download on any resource not yet approved for the trader: sign
 * in, ask for access, or show that the request is waiting for an admin.
 */
export function RequestAccessButton({
  resource,
  size = "sm",
}: {
  resource: PublicResource;
  size?: "sm" | "lg";
}) {
  const { t } = useLanguage();
  const { status } = useSession();
  const [open, setOpen] = useState(false);

  if (status !== "signed-in") {
    return (
      // Signs in in the pop-up and stays on this page, which then reloads.
      <SignInLink
        onClick={(event) => event.stopPropagation()}
        className={cn(
          pill(size),
          "bg-t-primary/10 text-t-primary hover:bg-t-primary hover:text-white",
        )}
      >
        <Lock className="size-4 shrink-0" aria-hidden />
        {t("res.signInToRequest")}
      </SignInLink>
    );
  }
  if (resource.access_status === "Pending") {
    return (
      <span className={cn(pill(size), "bg-t-soft text-t-muted")} role="status">
        <Clock3 className="size-4 shrink-0" aria-hidden />
        {t("res.accessRequested")}
      </span>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        className={cn(pill(size), "bg-t-primary text-white hover:bg-t-primary/90")}
      >
        <KeyRound className="size-4 shrink-0" aria-hidden />
        {t(resource.access_status === "Rejected" ? "res.requestAgain" : "res.requestAccess")}
      </button>
      <RequestAccessDialog resource={resource} open={open} onOpenChange={setOpen} />
    </>
  );
}

function RequestAccessDialog({
  resource,
  open,
  onOpenChange,
}: {
  resource: PublicResource;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  // Approved resources are emailed: the address on file, or one the trader adds here.
  const known = useQuery({
    queryKey: queryKeys.me.resourceEmail,
    queryFn: fetchMyResourceEmail,
    enabled: open,
    staleTime: 60_000,
  });
  const knownEmail = known.data?.email ?? "";
  const [email, setEmail] = useState("");
  useEffect(() => {
    if (open) setEmail(knownEmail);
  }, [open, knownEmail]);
  const send = useMutation({
    mutationFn: () => {
      const value = email.trim().toLowerCase();
      return requestResourceAccess(
        resource.id,
        reason.trim(),
        value !== knownEmail ? value : undefined,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.content.publicResources });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.resourceRequests });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.resourceEmail });
      onOpenChange(false);
      setReason("");
    },
  });
  const tooShort = reason.trim().length < MIN_REASON;
  const emailValid = EMAIL_PATTERN.test(email.trim());
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!tooShort && emailValid) send.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital w-[calc(100%-2rem)] max-w-md rounded-2xl border-t-border bg-t-surface p-6 text-t-ink">
        <DialogTitle className="font-display text-lg font-bold">
          {t("res.requestAccess")}
        </DialogTitle>
        <DialogDescription className="text-sm text-t-muted">
          {resource.title}
          {resource.provider ? ` · ${resource.provider}` : ""}. {t("res.requestText")}
        </DialogDescription>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-medium" htmlFor={`reason-${resource.id}`}>
            {t("res.whyNeed")}
          </label>
          <textarea
            id={`reason-${resource.id}`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={MAX_REASON}
            rows={4}
            required
            placeholder={t("res.whyPlaceholder")}
            className="w-full rounded-xl border border-t-border bg-t-bg px-3 py-2 text-sm outline-none focus:border-t-primary"
          />
          <p className="text-xs text-t-muted">
            {t("res.minChars", {
              count: reason.trim().length,
              max: MAX_REASON,
              min: MIN_REASON,
            })}
          </p>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium" htmlFor={`email-${resource.id}`}>
              {t("res.emailLabel")}
            </label>
            {!known.isPending && !knownEmail && (
              <p className="flex items-start gap-1.5 rounded-lg bg-t-soft px-3 py-2 text-xs text-t-ink">
                <Mail className="mt-0.5 size-3.5 shrink-0 text-t-primary" aria-hidden />
                {t("res.emailNeeded")}
              </p>
            )}
            <input
              id={`email-${resource.id}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              aria-invalid={email.trim() !== "" && !emailValid}
              className="h-10 w-full rounded-xl border border-t-border bg-t-bg px-3 text-sm outline-none focus:border-t-primary"
            />
            <p className="text-xs text-t-muted">{t("res.emailHint")}</p>
          </div>
          {send.error && (
            <p role="alert" className="text-sm text-red-600">
              {send.error.message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-lg border border-t-border px-4 text-sm font-medium"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={tooShort || !emailValid || send.isPending}
              className="h-10 rounded-lg bg-t-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {send.isPending ? t("common.sending") : t("res.sendRequest")}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
