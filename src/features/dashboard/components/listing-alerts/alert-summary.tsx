import { Link } from "@tanstack/react-router";
import type { ListingAlertInput } from "@/features/dashboard/api/alerts.api";
import {
  categoryName,
  readable,
  SELLERS,
  valueLabel,
} from "@/features/dashboard/lib/listing-alert-options";
import type { MessageKey } from "@/shared/i18n/use-language";
import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/** The review table, like the listing form's; each row jumps back to its step. */
export function AlertSummary({
  alert,
  onEdit,
}: {
  alert: ListingAlertInput;
  onEdit: (step: number) => void;
}) {
  const { t } = useLanguage();
  const any = (items: string[], label = t("al.any")) =>
    items.length ? items.map(valueLabel).join(", ") : label;
  const range = (min: number | null, max: number | null, unit: string) =>
    min === null && max === null
      ? t("al.any")
      : `${formatNumber(min ?? 0)} – ${max === null ? t("al.noLimit") : formatNumber(max)} ${unit}`.trim();
  const rows: [MessageKey, string, number][] = [
    [
      "al.lookingFor",
      alert.intent === "sell"
        ? t("al.sellersOffers")
        : alert.intent === "buy"
          ? t("al.buyersRequests")
          : t("al.offersAndRequests"),
      0,
    ],
    ["common.category", alert.categories.length ? alert.categories.map(categoryName).join(", ") : t("al.allCategories"), 1],
    ["common.product", any(alert.products), 1],
    ["filter.location", any(alert.regions), 1],
  ];
  if (alert.categories.length === 1 && alert.categories[0] === "coffee") {
    rows.push(
      ["ml.grade", any(alert.grades), 1],
      ["ml.process", any(alert.processes), 1],
      ["ml.transaction", any(alert.transaction_types), 1],
    );
  }
  rows.push(
    ["common.quantity", range(alert.min_quantity, alert.max_quantity, t("al.unit.quintal")), 1],
    ["common.price", range(alert.min_price, alert.max_price, alert.price_currency ?? ""), 2],
    ["al.postedBy", t(SELLERS.find((seller) => seller.id === alert.seller_verification)!.label), 2],
    ["al.keyword", alert.keyword ?? t("al.none"), 2],
  );
  return (
    <dl className="mt-3 space-y-2 text-sm">
      {rows.map(([label, value, step]) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <dt className="shrink-0 text-t-muted">{t(label)}</dt>
          <dd className="flex min-w-0 items-baseline gap-2 text-right font-medium">
            <span className="min-w-0 break-words">{value}</span>
            <button
              type="button"
              onClick={() => onEdit(step)}
              className="shrink-0 text-xs font-normal text-t-primary hover:underline"
              aria-label={t("al.changeLabel", { label: t(label).toLocaleLowerCase() })}
            >
              {t("al.change")}
            </button>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The newest live listings the alert would match, so the trader can check it before saving. */
export function MatchingNow({ total, items }: { total: number | null; items: ListingRecord[] }) {
  const { t } = useLanguage();
  if (total === null) return null;
  return (
    <div className="rounded-xl border border-t-border p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
        {t("al.matchingNow")}
      </p>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-t-muted">
          {t("al.nothingYet")}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-t-border">
          {items.map((listing) => (
            <li key={listing.id}>
              <Link
                to="/explore/offers/$postId"
                params={{ postId: listing.id }}
                target="_blank"
                className="flex items-baseline justify-between gap-3 rounded-md px-1 py-2 text-sm hover:bg-t-bg"
              >
                <span className="min-w-0 truncate font-medium text-t-ink">
                  {listing.intent === "sell" ? t("al.forSale") : t("al.wanted")}
                  {listing.product_name ?? readable(listing.product)}
                </span>
                <span className="shrink-0 text-xs text-t-muted">
                  {[listing.region && readable(listing.region), listing.quantity]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {total > items.length && (
        <p className="mt-2 text-xs text-t-muted">
          {t("al.andMore", { count: formatNumber(total - items.length) })}
        </p>
      )}
    </div>
  );
}
