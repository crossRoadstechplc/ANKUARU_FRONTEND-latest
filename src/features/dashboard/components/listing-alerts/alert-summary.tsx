import { Link } from "@tanstack/react-router";
import type { ListingAlertInput } from "@/features/dashboard/api/alerts.api";
import { categoryName, readable, SELLERS } from "@/features/dashboard/lib/listing-alert-options";
import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";

/** The review table, like the listing form's; each row jumps back to its step. */
export function AlertSummary({
  alert,
  onEdit,
}: {
  alert: ListingAlertInput;
  onEdit: (step: number) => void;
}) {
  const any = (items: string[], label = "Any") => (items.length ? items.join(", ") : label);
  const range = (min: number | null, max: number | null, unit: string) =>
    min === null && max === null ? "Any" : `${min ?? "0"} – ${max ?? "no limit"} ${unit}`.trim();
  const rows: [string, string, number][] = [
    [
      "Looking for",
      alert.intent === "sell"
        ? "Sellers' offers"
        : alert.intent === "buy"
          ? "Buyers' requests"
          : "Offers and requests",
      0,
    ],
    ["Category", any(alert.categories.map(categoryName), "All categories"), 1],
    ["Product", any(alert.products), 1],
    ["Location", any(alert.regions), 1],
  ];
  if (alert.categories.length === 1 && alert.categories[0] === "coffee") {
    rows.push(
      ["Grade", any(alert.grades), 1],
      ["Process", any(alert.processes), 1],
      ["Transaction", any(alert.transaction_types), 1],
    );
  }
  rows.push(
    ["Quantity", range(alert.min_quantity, alert.max_quantity, "quintals"), 1],
    ["Price", range(alert.min_price, alert.max_price, alert.price_currency ?? ""), 2],
    ["Posted by", SELLERS.find((seller) => seller.id === alert.seller_verification)!.label, 2],
    ["Keyword", alert.keyword ?? "None", 2],
  );
  return (
    <dl className="mt-3 space-y-2 text-sm">
      {rows.map(([label, value, step]) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <dt className="shrink-0 text-t-muted">{label}</dt>
          <dd className="flex min-w-0 items-baseline gap-2 text-right font-medium">
            <span className="min-w-0 break-words">{value}</span>
            <button
              type="button"
              onClick={() => onEdit(step)}
              className="shrink-0 text-xs font-normal text-t-primary hover:underline"
              aria-label={`Change ${label.toLowerCase()}`}
            >
              Change
            </button>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The newest live listings the alert would match, so the trader can check it before saving. */
export function MatchingNow({ total, items }: { total: number | null; items: ListingRecord[] }) {
  if (total === null) return null;
  return (
    <div className="rounded-xl border border-t-border p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
        Matching right now
      </p>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-t-muted">
          Nothing live matches yet. You will be notified as soon as something does.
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
                  {listing.intent === "sell" ? "For sale: " : "Wanted: "}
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
          and {(total - items.length).toLocaleString()} more
        </p>
      )}
    </div>
  );
}
