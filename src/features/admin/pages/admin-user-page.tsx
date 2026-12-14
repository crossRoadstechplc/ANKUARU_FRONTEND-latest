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
import { dateFormat } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

const route = getRouteApi("/admin/users/$userId");

const day = dateFormat({ dateStyle: "medium" });
const moment = dateFormat({ dateStyle: "medium", timeStyle: "short" });
const date = (value: string | null, format = day) => (value ? format.format(new Date(value)) : "—");

const TIER_LABELS = {
  registered: "adm.registered",
  individual: "kyc.verifiedIndividual",
  business: "kyc.verifiedBusiness",
} as const;

/** One trader in one place, for support questions and claim disputes. */
export function AdminUserPage() {
  const { t } = useLanguage();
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
        <div className="grid gap-4 lg:grid-cols-2" role="status" aria-label={t("adm.loadingUser")}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : overview.error ? (
        <FormAlert message={t("adm.userFailed", { error: overview.error.message })} />
      ) : (
        <UserOverview data={overview.data} />
      )}
    </>
  );
}

function UserOverview({ data }: { data: AdminUserOverview }) {
  const { t } = useLanguage();
  const { profile, legacy, listings, inquiries } = data;
  return (
    <>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold text-t-ink">
            {profile.display_name}
            {profile.verified && (
              <BadgeCheck className="h-5 w-5 text-t-success" aria-label={t("common.verified")} />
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
                {t("adm.importedProfileNotClaimed")}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t("dash.nav.account")}>
          <Facts
            rows={[
              ["Email", profile.email ?? (profile.has_account ? t("adm.noneTelegramSignIn") : "—")],
              [
                "Phone",
                profile.phone
                  ? `${profile.phone}${profile.phone_verified ? t("adm.verified") : t("adm.notVerified")}`
                  : "—",
              ],
              ["City", profile.city ?? "—"],
              ["Trades as", TRADER_ROLE_LABELS[profile.role]],
              ["Verification", t(TIER_LABELS[profile.verification_tier])],
              ["Joined", date(profile.account_created_at ?? profile.created_at)],
              ["Last sign-in", date(profile.last_sign_in_at, moment)],
              [
                "Signs in with",
                !profile.has_account
                  ? t("adm.noAccountYet")
                  : [
                      profile.email && t("adm.emailAndPassword"),
                      profile.has_telegram &&
                        `Telegram${profile.telegram_username ? ` (@${profile.telegram_username})` : ""}`,
                    ]
                      .filter(Boolean)
                      .join(" · "),
              ],
            ]}
          />
        </Card>

        <Card title={t("adm.importedProfile")}>
          {legacy ? (
            <Facts
              rows={[
                ["Legacy ID", legacy.source_id],
                ["Imported", date(legacy.imported_at)],
                ["Claimed", legacy.claimed_at ? date(legacy.claimed_at, moment) : t("adm.notYet")],
                [
                  "Claim phone",
                  legacy.claim_blocked || !legacy.claim_phone
                    ? t("adm.blockedNoUsablePhone")
                    : legacy.claim_phone,
                ],
              ]}
            />
          ) : (
            <Empty>{t("adm.registeredDirectlyNotImportedFrom")}</Empty>
          )}
        </Card>

        <Card title={t("tab.listings")} count={t("adm.activeTotal", { active: listings.active, total: listings.total })}>
          {listings.recent.length === 0 ? (
            <Empty>{t("search.noListings")}</Empty>
          ) : (
            <Rows>
              {listings.recent.map((listing) => (
                <Row
                  key={listing.id}
                  main={`${listing.product}`}
                  sub={`${listing.reference} · ${listing.intent === "sell" ? t("dash.sellOffer") : t("dash.buyRequest")} · ${date(listing.created_at)}`}
                  end={<StatusDot status={listing.status} />}
                />
              ))}
            </Rows>
          )}
        </Card>

        <Card title={t("dash.nav.inquiries")} count={t("adm.receivedSent", { received: inquiries.received, sent: inquiries.sent })}>
          {inquiries.recent.length === 0 ? (
            <Empty>{t("inq.noneYetText")}</Empty>
          ) : (
            <Rows>
              {inquiries.recent.map((inquiry) => (
                <Row
                  key={inquiry.id}
                  main={`${inquiry.received ? t("common.from") : t("common.to")} ${inquiry.counterpart_name ?? t("adm.aTrader")}`}
                  sub={`${inquiry.listing_product} · ${inquiry.listing_reference} · ${date(inquiry.created_at)}`}
                  end={<StatusDot status={inquiry.status} />}
                />
              ))}
            </Rows>
          )}
        </Card>

        <Card title={t("adm.kycHistory")}>
          {data.verification_requests.length === 0 ? (
            <Empty>{t("adm.noVerificationRequests")}</Empty>
          ) : (
            <Rows>
              {data.verification_requests.map((request) => (
                <Row
                  key={request.id}
                  main={
                    request.type === "business" ? t("adm.businessVerification") : t("adm.identityVerification")
                  }
                  sub={t("adm.submittedReviewed", { date: date(request.created_at), reviewed: request.reviewed_at ? t("adm.reviewedOn", { date: date(request.reviewed_at) }) : "" })}
                  end={<StatusDot status={request.status} />}
                />
              ))}
            </Rows>
          )}
        </Card>

        <Card title={t("adm.staffActions")}>
          {data.staff_actions.length === 0 ? (
            <Empty>{t("adm.noStaffHaveChangedThis")}</Empty>
          ) : (
            <Rows>
              {data.staff_actions.map((action) => (
                <Row
                  key={action.id}
                  main={actionLabel(action.action)}
                  sub={`${action.actor_name ?? t("adm.unknownStaffMember")} · ${date(action.created_at, moment)}`}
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
  const { tx } = useLanguage();
  return (
    <section className="rounded-xl border border-t-border bg-t-surface">
      <div className="flex items-center justify-between gap-3 border-b border-t-border px-4 py-3">
        <h2 className="text-[15px] font-semibold text-t-ink">{tx(title)}</h2>
        {count && <span className="text-xs text-t-muted">{count}</span>}
      </div>
      <div className="px-4 py-3">{children}</div>
    </section>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  const { tx } = useLanguage();
  return (
    <dl className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-t-muted">{tx(label)}</dt>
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
