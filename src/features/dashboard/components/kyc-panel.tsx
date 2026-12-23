import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, LoaderCircle, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  fetchMyKycApplication,
  submitKycApplication,
  type BusinessKycInput,
  type IndividualKycInput,
  type KycInput,
} from "@/features/auth/api/kyc.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { queryKeys } from "@/shared/api/query-keys";
import { track } from "@/shared/lib/analytics";

const field =
  "mt-1 w-full rounded-xl border border-t-border bg-t-surface px-3 py-2.5 text-sm outline-none transition focus:border-t-primary focus:ring-2 focus:ring-t-primary/15";

export function KycPanel() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.me.kyc, queryFn: fetchMyKycApplication });
  const application = query.data;
  const [identityMethod, setIdentityMethod] =
    useState<IndividualKycInput["identity_method"]>("Fayda");
  const [message, setMessage] = useState("");
  const mutation = useMutation({
    mutationFn: submitKycApplication,
    onSuccess: async (application) => {
      // The type of request only: never the ID, licence, TIN or any other detail.
      track("kyc_submitted", { verification_type: application.verification_type });
      await queryClient.invalidateQueries({ queryKey: queryKeys.me.kyc });
      setMessage("Your verification request was submitted for review.");
    },
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    const data = new FormData(event.currentTarget);
    let input: KycInput;
    if (user?.verification_tier === "individual" && user.verified) {
      input = {
        verification_type: "business",
        business_name: String(data.get("business_name") ?? "").trim(),
        registration_license: String(data.get("registration_license") ?? "").trim(),
        tin: String(data.get("tin") ?? "").trim(),
        representative_authority: String(data.get("representative_authority") ?? "").trim(),
        documents_reference: String(data.get("documents_reference") ?? "").trim(),
      } as BusinessKycInput;
    } else {
      input = {
        verification_type: "individual",
        identity_method: identityMethod,
        identity_reference: String(data.get("identity_reference") ?? "").trim(),
        notes: String(data.get("notes") ?? "").trim(),
      } as IndividualKycInput;
    }
    mutation.mutate(input);
  };

  if (query.isPending) {
    return (
      <DashPanel title="Identity and business verification">
        <p className="flex items-center gap-2 text-sm text-t-muted">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> Loading verification status…
        </p>
      </DashPanel>
    );
  }

  const tier = user?.verification_tier ?? "registered";
  const verified = user?.verified ?? false;
  const businessUpgrade = verified && tier === "individual";
  const canApplyIndividual = !verified && tier === "registered";
  const canApply = canApplyIndividual || businessUpgrade;

  return (
    <DashPanel title="Identity and business verification">
      <div className="mb-4 flex items-start gap-3 rounded-xl border border-t-border bg-t-bg/50 p-4">
        {verified ? (
          <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-t-success" aria-hidden />
        ) : (
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-t-muted" aria-hidden />
        )}
        <div>
          <p className="text-sm font-semibold text-t-ink">
            {tier === "business" && verified
              ? "Verified business"
              : tier === "individual" && verified
                ? "Verified individual"
                : "Registered user"}
          </p>
          <p className="mt-1 text-xs leading-5 text-t-muted">
            {verified
              ? "Verified traders can publish offers, post buy requests, and negotiate."
              : "Registered users can save offers and prepare listing drafts. Verify your identity to publish offers, post buy requests, and negotiate."}
          </p>
        </div>
      </div>

      {query.error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {query.error.message}
        </p>
      )}
      {message && (
        <p role="status" className="mb-3 text-sm text-t-success">
          {message}
        </p>
      )}
      {application?.status === "Pending" && (
        <div className="rounded-xl border border-t-primary/20 bg-t-primary/5 p-4">
          <p className="text-sm font-semibold text-t-ink">Verification is waiting for review</p>
          <p className="mt-1 text-sm text-t-muted">{application.document_summary}</p>
          <p className="mt-2 text-xs text-t-muted">
            Submitted {new Date(application.created_at).toLocaleDateString()}
          </p>
        </div>
      )}

      {tier === "business" && verified && !application?.status?.includes("Pending") && (
        <p className="rounded-xl border border-t-success/20 bg-t-success/5 p-4 text-sm text-t-success">
          Your account is approved to trade under a verified business profile.
        </p>
      )}

      {canApply && application?.status !== "Pending" && (
        <form className="grid gap-4" onSubmit={submit}>
          {businessUpgrade ? (
            <>
              <p className="text-sm text-t-muted">
                Your individual identity is verified. Add your company details to request business
                trading access.
              </p>
              <label className="text-sm font-semibold">
                Business name
                <input className={field} name="business_name" required maxLength={200} />
              </label>
              <label className="text-sm font-semibold">
                Registration or trade license number
                <input className={field} name="registration_license" required maxLength={120} />
              </label>
              <label className="text-sm font-semibold">
                TIN
                <input className={field} name="tin" required maxLength={80} />
              </label>
              <label className="text-sm font-semibold">
                Representative’s authority
                <textarea
                  className={`${field} min-h-20`}
                  name="representative_authority"
                  required
                  maxLength={1000}
                  placeholder="Describe the representative’s role and authority to act for this business."
                />
              </label>
              <label className="text-sm font-semibold">
                Registration, license, and authority document references
                <textarea
                  className={`${field} min-h-20`}
                  name="documents_reference"
                  required
                  maxLength={1000}
                  placeholder="Provide the secure review references for the required business documents."
                />
              </label>
            </>
          ) : (
            <>
              <p className="text-sm text-t-muted">
                Submit an identity reference for Fayda or a supported ID review. The KYC team will
                review your request.
              </p>
              <label className="text-sm font-semibold">
                Verification method
                <select
                  className={field}
                  value={identityMethod}
                  onChange={(event) =>
                    setIdentityMethod(event.target.value as IndividualKycInput["identity_method"])
                  }
                >
                  <option>Fayda</option>
                  <option>Supported ID review</option>
                </select>
              </label>
              <label className="text-sm font-semibold">
                Fayda or ID review reference
                <input
                  className={field}
                  name="identity_reference"
                  required
                  minLength={3}
                  maxLength={160}
                  placeholder="Enter a verification reference, not a password or PIN."
                />
              </label>
              <label className="text-sm font-semibold">
                Additional information <span className="font-normal text-t-muted">(optional)</span>
                <textarea className={`${field} min-h-20`} name="notes" maxLength={1000} />
              </label>
            </>
          )}
          {mutation.error && (
            <p role="alert" className="text-sm text-red-700">
              {mutation.error.message}
            </p>
          )}
          <button
            type="submit"
            disabled={mutation.isPending || !user?.phone_verified}
            className="ank-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-t-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {mutation.isPending && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
            {businessUpgrade ? "Submit business verification" : "Submit identity verification"}
          </button>
          {!user?.phone_verified && (
            <p className="text-xs text-t-muted">
              Verify your phone number before requesting KYC review.
            </p>
          )}
        </form>
      )}
    </DashPanel>
  );
}
