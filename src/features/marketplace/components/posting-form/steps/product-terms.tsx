import { useId } from "react";

import { getProductsForCategory, localName } from "@/features/marketplace/data/commodity-taxonomy";
import {
  latestExpiryKey,
  todayKey,
  type ProductLine,
} from "@/features/marketplace/schemas/listing.schema";
import { Switch } from "@/shared/components/ui/switch";
import { translate } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

import { fieldClass, FormField, FormSection } from "../form-field";
import type { LineChange } from "./step-props";

/** The product's name for labels, e.g. "Yirgacheffe", or "Product 2" before one is chosen. */
export function productName(line: ProductLine, index: number) {
  const product = line.categoryId
    ? getProductsForCategory(line.categoryId).find((item) => item.id === line.productId)
    : undefined;
  return product ? localName(product) : translate("post.productN", { n: index + 1 });
}

/** One product's price, then its availability dates. */
export function ProductTerms({
  line,
  onChange,
  error,
}: {
  line: ProductLine;
  onChange: LineChange;
  /** The problem with this product, if any. */
  error: string;
}) {
  const { t } = useLanguage();
  return (
    <>
      <FormSection title={t("post.price")}>
        <PriceFields line={line} onChange={onChange} invalid={Boolean(error && line.priceAmount)} />
      </FormSection>
      <FormSection title={t("offer.availability")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t("post.availableFrom")} hint={t("post.optional")}>
            <input
              type="date"
              value={line.availableFrom}
              onChange={(e) => onChange("availableFrom", e.target.value)}
              className={fieldClass}
            />
          </FormField>
          <FormField label={t("post.expiresAt")} hint={t("post.required")}>
            <input
              type="date"
              required
              min={todayKey()}
              max={latestExpiryKey()}
              value={line.expiresAt}
              onChange={(e) => onChange("expiresAt", e.target.value)}
              aria-invalid={Boolean(error && !line.expiresAt) || undefined}
              className={fieldClass}
            />
          </FormField>
        </div>
      </FormSection>
    </>
  );
}

/** "Price on request", or the price, for one product. */
function PriceFields({
  line,
  onChange,
  invalid,
}: {
  line: ProductLine;
  onChange: LineChange;
  invalid: boolean;
}) {
  const { t } = useLanguage();
  const switchId = useId();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {line.priceOnRequest ? (
        <p className="flex min-h-11 flex-1 items-center rounded-lg bg-t-bg px-3 text-sm text-t-muted">
          {t("post.buyersWillAsk")}
        </p>
      ) : (
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-t-muted">
            $
          </span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={line.priceAmount}
            aria-label={t("post.price")}
            aria-invalid={invalid}
            onChange={(e) => onChange("priceAmount", e.target.value)}
            placeholder="2,450"
            className={`${fieldClass} pl-7 pr-20 tabular-nums`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-t-muted">
            USD / MT
          </span>
        </div>
      )}
      <label
        htmlFor={switchId}
        className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-t-ink"
      >
        <Switch
          id={switchId}
          checked={line.priceOnRequest}
          onCheckedChange={(checked) => onChange("priceOnRequest", checked)}
        />
        {t("post.priceOnRequest")}
      </label>
    </div>
  );
}
