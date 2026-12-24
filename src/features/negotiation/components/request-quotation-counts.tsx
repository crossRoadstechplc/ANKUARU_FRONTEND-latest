import { Link } from "@tanstack/react-router";
import { FileSignature } from "lucide-react";

import type { UserIoiRow } from "@/features/dashboard/data/dashboard";
import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/** "3 quotations · 1 new" under a buy request in My listings; plain text, the row opens the details. */
export function QuotationCountLine({ row }: { row: UserIoiRow }) {
  const { t } = useLanguage();
  if (row.intent !== "buy" || !row.quotations) return null;
  return (
    <span className="mt-0.5 block text-xs font-medium text-t-primary">
      {t(row.quotations === 1 ? "rq.countOne" : "rq.countMany", {
        n: formatNumber(row.quotations),
      })}
      {row.newQuotations ? (
        <span className="ml-1.5 rounded-full bg-t-cta px-1.5 py-px text-[10px] font-bold uppercase text-white">
          {t("rq.newCount", { n: formatNumber(row.newQuotations) })}
        </span>
      ) : null}
    </span>
  );
}

/** The quotations on a buy request, with the way to compare them, in the listing drawer. */
export function RequestQuotationsCallout({ listing }: { listing: ListingRecord }) {
  const { t } = useLanguage();
  const count = listing.quotation_count ?? 0;
  return (
    <section className="rounded-lg border border-t-border bg-t-bg/60 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <FileSignature className="h-4 w-4 text-t-primary" aria-hidden />
        {t(count === 1 ? "rq.countOne" : "rq.countMany", { n: formatNumber(count) })}
      </h3>
      <p className="mt-1 text-sm text-t-muted">
        {count === 0
          ? t("rq.noneYet")
          : t("rq.calloutCounts", {
              fresh: formatNumber(listing.new_quotation_count ?? 0),
              shortlisted: formatNumber(listing.shortlisted_count ?? 0),
            })}
      </p>
      <Link
        to="/dashboard/iois/$listingId/quotations"
        params={{ listingId: listing.id }}
        className="ank-btn mt-3 inline-flex min-h-10 items-center rounded-lg bg-t-primary px-4 text-sm font-semibold text-white"
      >
        {t("rq.viewQuotations")}
      </Link>
    </section>
  );
}
