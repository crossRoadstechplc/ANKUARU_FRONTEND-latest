import { gradeDisplay, processLabel, unitLabel } from "@/features/marketplace/lib/commodity-labels";
import type { CoffeeProcess } from "@/features/marketplace/types/commodity";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import type { DeliveryTerms, QuotationStatus } from "../api/quotations.api";
import { addisDate } from "../lib/quotation-form";

/** "1250.5" ETB → "ETB 1,250.50": exact strings, shown with grouping and two decimals at most four. */
export function formatAmount(value: string, currency: string) {
  const [whole = "0", fraction = ""] = value.split(".");
  const decimals = fraction.replace(/0+$/, "").padEnd(2, "0");
  return `${currency} ${formatNumber(Number(whole))}.${decimals}`;
}

export function formatQuantityText(value: string, unit: string) {
  const [whole = "0", fraction = ""] = value.split(".");
  const rest = fraction.replace(/0+$/, "");
  return `${formatNumber(Number(whole))}${rest ? `.${rest}` : ""} ${unitLabel(unit)}`;
}

export function deliveryTermsLabel(terms: DeliveryTerms, other?: string | null) {
  return terms === "other" && other ? other : (`quote.terms.${terms}` as MessageKey);
}

const STATUS_STYLE: Record<QuotationStatus, string> = {
  submitted: "bg-sky-50 text-sky-800 ring-sky-200",
  shortlisted: "bg-violet-50 text-violet-800 ring-violet-200",
  negotiating: "bg-amber-50 text-amber-800 ring-amber-200",
  accepted: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  declined: "bg-red-50 text-red-800 ring-red-200",
  withdrawn: "bg-t-bg text-t-muted ring-t-border",
  expired: "bg-t-bg text-t-muted ring-t-border",
  unsuccessful: "bg-t-bg text-t-muted ring-t-border",
};

export function QuotationStatusBadge({ status }: { status: QuotationStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        STATUS_STYLE[status],
      )}
    >
      {t(`quote.status.${status}` as MessageKey)}
    </span>
  );
}

export type SummaryTerms = {
  price_per_unit: string;
  currency: string;
  quantity: string;
  unit: string;
  total_amount: string | null;
  grade: string | null;
  process: string | null;
  origin: string | null;
  harvest_year: number | null;
  delivery_terms: DeliveryTerms;
  delivery_terms_other: string | null;
  delivery_location: string;
  delivery_date: string;
  /** A timestamp from the API, or a calendar day from the form. */
  valid_until: string;
  delivery_notes: string | null;
  message: string | null;
};

/** A quotation's terms as a definition list: review step, view dialog, seller's list. */
export function QuotationSummary({
  terms,
  className,
}: {
  terms: SummaryTerms;
  className?: string;
}) {
  const { t, tx } = useLanguage();
  const rows: [MessageKey, string][] = [
    [
      "quote.pricePerUnitPlain",
      `${formatAmount(terms.price_per_unit, terms.currency)} / ${unitLabel(terms.unit)}`,
    ],
    ["quote.quantity", formatQuantityText(terms.quantity, terms.unit)],
  ];
  if (terms.grade) rows.push(["quote.grade", gradeDisplay(terms.grade)]);
  if (terms.process) rows.push(["quote.process", processLabel(terms.process as CoffeeProcess)]);
  if (terms.origin) rows.push(["quote.origin", terms.origin]);
  if (terms.harvest_year) rows.push(["quote.harvestYear", String(terms.harvest_year)]);
  rows.push(
    [
      "quote.deliveryTerms",
      tx(deliveryTermsLabel(terms.delivery_terms, terms.delivery_terms_other)),
    ],
    ["quote.deliveryLocation", terms.delivery_location],
    ["quote.deliveryDate", terms.delivery_date],
    [
      "quote.validUntil",
      terms.valid_until.length > 10 ? addisDate(terms.valid_until) : terms.valid_until,
    ],
  );
  if (terms.delivery_notes) rows.push(["quote.deliveryNotes", terms.delivery_notes]);

  return (
    <div className={className}>
      <dl className="divide-y divide-t-border overflow-hidden rounded-xl border border-t-border text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[9rem_1fr] gap-3 px-4 py-2.5">
            <dt className="text-t-muted">{t(label)}</dt>
            <dd className="break-words font-medium text-t-ink">{value}</dd>
          </div>
        ))}
        {terms.total_amount && (
          <div className="grid grid-cols-[9rem_1fr] gap-3 bg-t-bg/60 px-4 py-2.5">
            <dt className="text-t-muted">{t("quote.total")}</dt>
            <dd className="font-semibold tabular-nums text-t-ink">
              {formatAmount(terms.total_amount, terms.currency)}
            </dd>
          </div>
        )}
      </dl>
      {terms.message && (
        <p className="mt-3 whitespace-pre-line rounded-xl bg-t-bg px-4 py-3 text-sm text-t-ink">
          {terms.message}
        </p>
      )}
    </div>
  );
}
