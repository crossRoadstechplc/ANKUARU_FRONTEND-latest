import { useMutation } from "@tanstack/react-query";
import { BadgeCheck, CircleUserRound, MapPin, Save, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { refreshAccount, updateProfile } from "@/features/auth/api/auth.api";
import { useSession } from "@/features/auth/hooks/use-session";
import type { AccountUser } from "@/features/auth/lib/session";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { KycPanel } from "@/features/dashboard/components/kyc-panel";
import { PhoneVerificationPanel } from "@/features/dashboard/components/phone-verification-panel";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";

const profileSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Enter your name or business name.")
    .max(100, "Use 100 characters or fewer."),
  role: z.enum(["buyer", "seller", "both"]),
  city: z.string().trim().min(1, "Enter your city.").max(100, "Use 100 characters or fewer."),
});

const field =
  "mt-1 w-full rounded-xl border border-t-border bg-t-surface px-3 py-2.5 text-sm outline-none transition focus:border-t-primary focus:ring-2 focus:ring-t-primary/15";

const roleLabels: Record<AccountUser["role"], string> = {
  buyer: "Buyer",
  seller: "Seller",
  both: "Buyer and seller",
};

export function ProfilePage() {
  const { user } = useSession();
  const [displayName, setDisplayName] = useState(user?.display_name ?? "");
  const [role, setRole] = useState<AccountUser["role"]>(user?.role ?? "both");
  const [city, setCity] = useState(user?.city ?? "");
  const [validationMessage, setValidationMessage] = useState("");
  const mutation = useMutation({ mutationFn: updateProfile });

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name);
    setRole(user.role);
    setCity(user.city ?? "");
  }, [user]);

  useEffect(() => {
    void refreshAccount();
    const onFocus = () => void refreshAccount();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const changed = Boolean(
    user && (displayName !== user.display_name || role !== user.role || city !== (user.city ?? "")),
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = profileSchema.safeParse({ display_name: displayName, role, city });
    if (!result.success) {
      setValidationMessage(result.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }
    setValidationMessage("");
    mutation.mutate(result.data);
  };

  const clearFeedback = () => {
    setValidationMessage("");
    mutation.reset();
  };

  const initials = (user?.display_name ?? "Trader")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <>
      <PageHeader
        title="Business profile"
        subtitle="Your details, verification and how other traders see you."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid gap-5">
          <DashPanel title="Profile details">
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-t-border bg-t-bg/50 p-4">
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-t-primary text-sm font-bold text-white"
                aria-hidden
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-t-ink">{user?.display_name}</p>
                <p className="truncate text-sm text-t-muted">{user?.email}</p>
              </div>
            </div>

            <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} onChange={clearFeedback}>
              <label className="text-sm font-semibold text-t-ink sm:col-span-2">
                Full name
                <input
                  className={field}
                  autoComplete="name"
                  maxLength={100}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Enter your full name"
                  required
                />
              </label>
              <label className="text-sm font-semibold text-t-ink sm:col-span-2">
                City
                <input
                  className={field}
                  autoComplete="address-level2"
                  maxLength={100}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  required
                />
              </label>
              <label className="text-sm font-semibold text-t-ink sm:col-span-2">
                How you trade
                <select
                  className={field}
                  value={role}
                  onChange={(event) => setRole(event.target.value as AccountUser["role"])}
                >
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                  <option value="both">Buyer and seller</option>
                </select>
              </label>

              {(validationMessage || mutation.error) && (
                <p className="sm:col-span-2 text-sm font-medium text-red-700" role="alert">
                  {validationMessage || mutation.error?.message}
                </p>
              )}
              {mutation.isSuccess && (
                <p className="sm:col-span-2 text-sm font-medium text-t-success" role="status">
                  Your profile has been saved.
                </p>
              )}

              <button
                type="submit"
                disabled={!changed || mutation.isPending}
                className="ank-btn inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-t-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
              >
                <Save className="h-4 w-4" aria-hidden />
                {mutation.isPending ? "Saving…" : "Save profile"}
              </button>
            </form>
          </DashPanel>
          <PhoneVerificationPanel />
          <KycPanel />
        </div>

        <DashPanel title="Account">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <CircleUserRound className="mt-0.5 h-5 w-5 shrink-0 text-t-primary" aria-hidden />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                  Trading role
                </p>
                <p className="mt-1 text-sm font-semibold text-t-ink">
                  {user ? roleLabels[user.role] : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              {user?.verified ? (
                <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-t-success" aria-hidden />
              ) : (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-t-muted" aria-hidden />
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                  Verification
                </p>
                <p className="mt-1 text-sm font-semibold text-t-ink">
                  {user?.verification_tier === "business" && user.verified
                    ? "Verified business"
                    : user?.verification_tier === "individual" && user.verified
                      ? "Verified individual"
                      : "Registered user"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-t-primary" aria-hidden />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">City</p>
                <p className="mt-1 text-sm font-semibold text-t-ink">{user?.city || "—"}</p>
              </div>
            </div>
            {user?.verified && user.verification_tier === "business" && user.business_name && (
              <div className="flex items-start gap-3">
                <CircleUserRound className="mt-0.5 h-5 w-5 shrink-0 text-t-primary" aria-hidden />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                    Trading as
                  </p>
                  <p className="mt-1 text-sm font-semibold text-t-ink">{user.business_name}</p>
                </div>
              </div>
            )}
            <div className="border-t border-t-border pt-4">
              <p className="text-xs leading-relaxed text-t-muted">
                Phone verification is {user?.phone_verified ? "complete" : "pending"}. Registered
                users can prepare listings; verified traders can publish and negotiate.
              </p>
            </div>
          </div>
        </DashPanel>
      </div>
    </>
  );
}
