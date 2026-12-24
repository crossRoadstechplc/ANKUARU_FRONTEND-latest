import type { ReactNode } from "react";

import { IntentTag, StatusTag } from "@/features/dashboard/components/ui/workspace";
import { formatDashDate, type UserIoiRow } from "@/features/dashboard/data/dashboard";
import { QuotationCountLine } from "@/features/negotiation/components/request-quotation-counts";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * The trader's listings as an Ant Design-style table. Rows open the listing's
 * details; `action` adds a last column (publish, verify, and so on).
 */
export function ListingsTable({
  rows,
  onOpen,
  action,
  compact = false,
}: {
  rows: UserIoiRow[];
  onOpen: (row: UserIoiRow) => void;
  action?: (row: UserIoiRow) => ReactNode;
  /** Fewer columns, for the overview card. */
  compact?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div className="overflow-x-auto">
      <table
        className={`ws-table responsive-table w-full text-left text-sm ${compact ? "min-w-[520px]" : "min-w-[760px]"}`}
      >
        <thead>
          <tr className="text-xs text-t-muted">
            <th className="px-5 py-3 font-medium">{t("inq.reference")}</th>
            <th className="px-3 py-3 font-medium">{t("common.product")}</th>
            <th className="px-3 py-3 font-medium">{t("ml.csv.intent")}</th>
            {!compact && <th className="px-3 py-3 font-medium">{t("common.quantity")}</th>}
            <th className="px-3 py-3 font-medium">{t("common.status")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("common.views")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("ml.csv.inquiries")}</th>
            {!compact && <th className="px-3 py-3 text-right font-medium">{t("ml.posted")}</th>}
            {action && <th className="px-5 py-3 text-right font-medium">{t("lt.action")}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="cursor-pointer" onClick={() => onOpen(row)}>
              <td data-label={t("inq.reference")} className="px-5 py-3 sm:py-2.5">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(row);
                  }}
                  className="text-left font-medium text-t-primary hover:underline"
                >
                  {row.reference}
                </button>
              </td>
              <td data-label={t("common.product")} className="px-3 py-3 text-t-ink sm:py-2.5">
                {row.product}
              </td>
              <td data-label={t("ml.csv.intent")} className="px-3 py-3 sm:py-2.5">
                <IntentTag intent={row.intent} />
              </td>
              {!compact && (
                <td data-label={t("common.quantity")} className="px-3 py-3 tabular-nums text-t-ink sm:py-2.5">
                  {row.quantity}
                </td>
              )}
              <td data-label={t("common.status")} className="px-3 py-3 sm:py-2.5">
                <StatusTag status={row.status} />
                {row.fulfillment && row.fulfillment !== "open" && (
                  <span className="mt-1 block text-xs font-medium text-emerald-700">
                    {t(`order.fulfillment.${row.fulfillment}`)}
                  </span>
                )}
              </td>
              <td
                data-label={t("common.views")}
                className="px-3 py-3 text-right tabular-nums text-t-ink sm:py-2.5"
              >
                {formatNumber(row.views)}
              </td>
              <td
                data-label={t("ml.csv.inquiries")}
                className="px-3 py-3 text-right tabular-nums text-t-ink sm:py-2.5"
              >
                {formatNumber(row.inquiries)}
                <QuotationCountLine row={row} />
              </td>
              {!compact && (
                <td
                  data-label={t("ml.posted")}
                  className="whitespace-nowrap px-3 py-3 text-right text-xs text-t-muted sm:py-2.5"
                >
                  {formatDashDate(row.postedAt)}
                </td>
              )}
              {action && (
                <td
                  data-label={t("lt.action")}
                  className="px-5 py-3 text-right sm:py-2.5"
                  onClick={(event) => event.stopPropagation()}
                >
                  {action(row)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
