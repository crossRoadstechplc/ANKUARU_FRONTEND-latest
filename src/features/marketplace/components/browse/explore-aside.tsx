import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Bookmark, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import type { IntentCounts } from "@/features/marketplace/hooks/use-browse-offers";
import type { OfferSearch } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

type Intent = NonNullable<OfferSearch["intent"]>;

function AsideCard({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-t-bg/70 p-5 ring-1 ring-inset ring-t-border/70">
      {title && <h2 className="mb-3 text-base font-semibold text-t-ink">{title}</h2>}
      {children}
    </section>
  );
}

const primaryLink =
  "inline-flex min-h-9 w-full items-center justify-center rounded-full bg-t-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-t-primary/90";
const outlineLink =
  "inline-flex min-h-9 w-full items-center justify-center rounded-full border border-t-primary/40 px-4 text-sm font-semibold text-t-primary transition-colors hover:bg-t-primary/5";

/** The signed-in trader's profile and posting shortcuts, or a sign-in prompt for guests. */
function AccountCard() {
  const { status, user } = useSession();
  if (status !== "signed-in" || !user) {
    return (
      <AsideCard title="Trade on Ankuaru">
        <p className="text-sm leading-6 text-t-muted">
          Sign in to contact sellers, save listings and post your own offers.
        </p>
        <div className="mt-4 space-y-2">
          <SignInLink next="/explore/offers" className={primaryLink}>
            Sign in
          </SignInLink>
          <button type="button" onClick={() => openPostListing()} className={outlineLink}>
            Post a listing
          </button>
        </div>
      </AsideCard>
    );
  }
  return (
    <AsideCard>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-t-primary text-lg font-bold text-white">
          {user.display_name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-t-ink">{user.display_name}</p>
          <p className="truncate text-xs capitalize text-t-muted">
            {user.role === "both" ? "Buyer & seller" : user.role}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 text-sm">
        <span className="text-t-ink">Verification</span>
        {user.verified ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-t-success">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden /> Not verified
          </span>
        )}
      </div>
      {!user.verified && (
        <Link
          to="/dashboard/profile"
          className="mt-2 inline-block text-sm font-semibold text-t-primary hover:underline"
        >
          Get verified to build trust
        </Link>
      )}
      <div className="mt-4 space-y-2">
        <Link to="/dashboard/post-listing" search={{ intent: "sell" }} className={primaryLink}>
          Post a sell offer
        </Link>
        <Link to="/dashboard/post-listing" search={{ intent: "buy" }} className={outlineLink}>
          Post a buy request
        </Link>
      </div>
    </AsideCard>
  );
}

/** How many listings of each kind are live, each switching the results to that kind. */
function MarketCard({
  counts,
  intent,
  onIntentChange,
}: {
  counts: IntentCounts;
  intent: OfferSearch["intent"];
  onIntentChange: (intent: Intent) => void;
}) {
  const rows: { id: Intent; label: string }[] = [
    { id: "sell", label: "Sell offers" },
    { id: "buy", label: "Buy requests" },
  ];
  return (
    <AsideCard title="Market today">
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onIntentChange(row.id)}
              aria-pressed={intent === row.id}
              className={cn(
                "flex min-h-10 w-full items-center justify-between rounded-lg px-2 text-sm transition-colors hover:bg-t-surface",
                intent === row.id ? "font-semibold text-t-primary" : "text-t-ink",
              )}
            >
              {row.label}
              <span className="tabular-nums">{counts[row.id].toLocaleString()}</span>
            </button>
          </li>
        ))}
      </ul>
    </AsideCard>
  );
}

function SavedCard({ savedCount }: { savedCount: number }) {
  return (
    <AsideCard>
      <Link
        to="/dashboard/saved"
        className="group flex items-center gap-3 text-sm font-semibold text-t-ink"
      >
        <Bookmark className="h-4 w-4 text-t-primary" aria-hidden />
        <span className="flex-1">
          Saved listings: <span className="tabular-nums">{savedCount}</span>
        </span>
        <ArrowRight
          className="h-4 w-4 text-t-muted transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </AsideCard>
  );
}

/** The right-hand column: account, market totals and saved listings. */
export function ExploreAside({
  counts,
  intent,
  onIntentChange,
  savedCount,
}: {
  counts: IntentCounts;
  intent: OfferSearch["intent"];
  onIntentChange: (intent: Intent) => void;
  savedCount: number;
}) {
  return (
    <aside aria-label="Your account and market summary" className="space-y-4">
      <AccountCard />
      <MarketCard counts={counts} intent={intent} onIntentChange={onIntentChange} />
      <SavedCard savedCount={savedCount} />
    </aside>
  );
}
