import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import type { ReactNode } from "react";

import { fetchAdminUserOverview, type AdminUserOverview } from "@/features/admin/api/admin.api";
import { StaffRoleBadge, StatusPill } from "@/features/admin/components/users/status-badges";
import { StatusDot } from "@/features/admin/components/tables/table-cells";
import { actionLabel } from "@/features/admin/lib/activity-labels";
import { TRADER_ROLE_LABELS } from "@/features/admin/lib/roles";
import { FormAlert } from "@/features/auth/components/form-alert";
import { queryKeys } from "@/shared/api/query-keys";
import { Skeleton } from "@/shared/components/ui/skeleton";

const route = getRouteApi("/admin/users/$userId");

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
const moment = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
const date = (value: string | null, format = day) => (value ? format.format(new Date(value)) : "—");

const TIER_LABELS = {
  registered: "Registered",
  individual: "Verified individual",
  business: "Verified business",
} as const;

/** One trader in one place, for support questions and claim disputes. */
export function AdminUserPage() {
  const { userId } = route.useParams();
  const overview = useQuery({
    queryKey: queryKeys.admin.userOverview(userId),
    queryFn: () => fetchAdminUserOverview(userId),
  });

  return (
    <>
      <Link
        to="/admin/users"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-t-muted hover:text-t-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Users
      </Link>
      {overview.isPending ? (
        <div className="grid gap-4 lg:grid-cols-2" role="status" aria-label="Loading user">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : overview.error ? (
        <FormAlert message={`This user could not be loaded: ${overview.error.message}`} />
      ) : (
        <UserOverview data={overview.data} />
      )}
    </>
  );
}

function UserOverview({ data }: { data: AdminUserOverview }) {
  const { profile, legacy, listings, inquiries } = data;
  return (
    <>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold text-t-ink">
            {profile.display_name}
            {profile.verified && (
              <BadgeCheck className="h-5 w-5 text-t-success" aria-label="Verified" />
            )}
          </h1>
          {profile.business_name && profile.business_name !== profile.display_name && (
            <p className="mt-0.5 text-sm text-t-muted">{profile.business_name}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusPill status={profile.status} />
            <StaffRoleBadge role={profile.account_role} />
            {!profile.has_account && (
              <span className="rounded border border-amber-200 bg-amber-50 px-2 py-px text-xs leading-5 text-amber-800">
                Imported profile · not claimed
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Account">
          <Facts
            rows={[
              ["Email", profile.email ?? (profile.has_account ? "None (Telegram sign-in)" : "—")],
              [
                "Phone",
                profile.phone
                  ? `${profile.phone}${profile.phone_verified ? " · verified" : " · not verified"}`
                  : "—",
              ],
              ["City", profile.city ?? "—"],
              ["Trades as", TRADER_ROLE_LABELS[profile.role]],
              ["Verification", TIER_LABELS[profile.verification_tier]],
              ["Joined", date(profile.account_created_at ?? profile.created_at)],
              ["Last sign-in", date(profile.last_sign_in_at, moment)],
              [
                "Signs in with",
                !profile.has_account
                  ? "No account yet"
                  : [
                      profile.email && "Email and password",
                      profile.has_telegram &&
                        `Telegram${profile.telegram_username ? ` (@${profile.telegram_username})` : ""}`,
                    ]
                      .filter(Boolean)
                      .join(" · "),
              ],
            ]}
          />
        </Card>

        <Card title="Imported profile">
          {legacy ? (
            <Facts
              rows={[
                ["Legacy ID", legacy.source_id],
                ["Imported", date(legacy.imported_at)],
                ["Claimed", legacy.claimed_at ? date(legacy.claimed_at, moment) : "Not yet"],
                [
                  "Claim phone",
                  legacy.claim_blocked || !legacy.claim_phone
                    ? "Blocked (no usable phone)"
                    : legacy.claim_phone,
                ],
              ]}
            />
          ) : (
            <Empty>Registered directly, not imported from the old site.</Empty>
          )}
        </Card>

        <Card title="Listings" count={`${listings.active} active · ${listings.total} total`}>
          {listings.recent.length === 0 ? (
            <Empty>No listings yet.</Empty>
          ) : (
            <Rows>
              {listings.recent.map((listing) => (
                <Row
                  key={listing.id}
                  main={`${listing.product}`}
                  sub={`${listing.reference} · ${listing.intent === "sell" ? "Sell offer" : "Buy request"} · ${date(listing.created_at)}`}
                  end={<StatusDot status={listing.status} />}
                />
              ))}
            </Rows>
          )}
        </Card>

        <Card title="Inquiries" count={`${inquiries.received} received · ${inquiries.sent} sent`}>
          {inquiries.recent.length === 0 ? (
            <Empty>No inquiries yet.</Empty>
          ) : (
            <Rows>
              {inquiries.recent.map((inquiry) => (
                <Row
                  key={inquiry.id}
                  main={`${inquiry.received ? "From" : "To"} ${inquiry.counterpart_name ?? "a trader"}`}
                  sub={`${inquiry.listing_product} · ${inquiry.listing_reference} · ${date(inquiry.created_at)}`}
                  end={<StatusDot status={inquiry.status} />}
                />
              ))}
            </Rows>
          )}
        </Card>

        <Card title="KYC history">
          {data.verification_requests.length === 0 ? (
            <Empty>No verification requests.</Empty>
          ) : (
            <Rows>
              {data.verification_requests.map((request) => (
                <Row
                  key={request.id}
                  main={
                    request.type === "business" ? "Business verification" : "Identity verification"
                  }
                  sub={`Submitted ${date(request.created_at)}${request.reviewed_at ? ` · reviewed ${date(request.reviewed_at)}` : ""}`}
                  end={<StatusDot status={request.status} />}
                />
              ))}
            </Rows>
          )}
        </Card>

        <Card title="Staff actions">
          {data.staff_actions.length === 0 ? (
            <Empty>No staff have changed this account.</Empty>
          ) : (
            <Rows>
              {data.staff_actions.map((action) => (
                <Row
                  key={action.id}
                  main={actionLabel(action.action)}
                  sub={`${action.actor_name ?? "Unknown staff member"} · ${date(action.created_at, moment)}`}
                />
              ))}
            </Rows>
          )}
        </Card>
      </div>
    </>
  );
}

function Card({ title, count, children }: { title: string; count?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-t-border bg-t-surface">
      <div className="flex items-center justify-between gap-3 border-b border-t-border px-4 py-3">
        <h2 className="text-[15px] font-semibold text-t-ink">{title}</h2>
        {count && <span className="text-xs text-t-muted">{count}</span>}
      </div>
      <div className="px-4 py-3">{children}</div>
    </section>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-t-muted">{label}</dt>
          <dd className="min-w-0 break-words text-t-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Rows({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-t-border/70">{children}</ul>;
}

function Row({ main, sub, end }: { main: string; sub: string; end?: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="truncate text-sm text-t-ink">{main}</p>
        <p className="truncate text-xs text-t-muted">{sub}</p>
      </div>
      {end}
    </li>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-t-muted">{children}</p>;
}
