import { useId } from "react";

import { getProductsForCategory, localName } from "@/features/marketplace/data/commodity-taxonomy";
import { translate } from "@/shared/i18n/translate";
import {
  latestExpiryKey,
  listingErrorProduct,
  todayKey,
  type ProductLine,
} from "@/features/marketplace/schemas/listing.schema";

import { Switch } from "@/shared/components/ui/switch";

import { fieldClass, FormField, FormSection, StepHeader } from "../form-field";
import type { LineChange, StepProps } from "./step-props";
import { useLanguage } from "@/shared/i18n/use-language";

/** The product's name for labels, e.g. "Yirgacheffe", or "Product 2" before one is chosen. */
export function productName(line: ProductLine, index: number) {
  const product = line.categoryId
    ? getProductsForCategory(line.categoryId).find((item) => item.id === line.productId)
    : undefined;
  return product ? localName(product) : translate("post.productN", { n: index + 1 });
}

/** Price per product, then the availability and description every product shares. */
export function DetailsStep({ draft, setField, setProductField, error }: StepProps) {
  const { t } = useLanguage();
  // The first product's fields live on the draft itself.
  const setFirst = setField as LineChange;
  const lines: { line: ProductLine; change: LineChange }[] = [
    { line: draft, change: setFirst },
    ...draft.extraProducts.map((line, index) => ({
      line,
      change: ((key, value) => setProductField(index, key, value)) as LineChange,
    })),
  ];
  const multiple = lines.length > 1;

  return (
    <div className="space-y-5">
      <StepHeader title={t("post.pricingTerms")} />
      <FormSection title={t("post.price")}>
        {multiple ? (
          <div className="space-y-3">
            {lines.map(({ line, change }, index) => (
              <PriceFields
                key={index}
                line={line}
                onChange={change}
                label={productName(line, index)}
                invalid={Boolean(listingErrorProduct(error) === index + 1 && line.priceAmount)}
                compact
              />
            ))}
          </div>
        ) : (
          <PriceFields
            line={draft}
            onChange={setFirst}
            label={t("post.price")}
            invalid={Boolean(error && draft.priceAmount)}
          />
        )}
      </FormSection>
      <FormSection title={t("post.availabilityNotes")}>
        <FormField
          label={t("post.availableFrom")}
          hint={t(multiple ? "post.appliesAll" : "post.optional")}
          className="sm:max-w-xs"
        >
          <input
            type="date"
            value={draft.availableFrom}
            onChange={(e) => setField("availableFrom", e.target.value)}
            className={fieldClass}
          />
        </FormField>
        <FormField
          label={t("post.expiresAt")}
          hint={t(multiple ? "post.appliesAll" : "post.required")}
          className="sm:max-w-xs"
        >
          <input
            type="date"
            required
            min={todayKey()}
            max={latestExpiryKey()}
            value={draft.expiresAt}
            onChange={(e) => setField("expiresAt", e.target.value)}
            aria-invalid={Boolean(error && !draft.expiresAt) || undefined}
            className={fieldClass}
          />
        </FormField>
        <FormField
          label={t("post.description")}
          hint={t(multiple ? "post.appliesAll" : "post.optional")}
        >
          <textarea
            value={draft.description}
            onChange={(e) => setField("description", e.target.value)}
            rows={4}
            placeholder={t("post.descriptionPlaceholder")}
            className={`${fieldClass} min-h-[7rem] resize-y leading-6`}
          />
        </FormField>
      </FormSection>
    </div>
  );
}

/** "Price on request", or the price, for one product. */
function PriceFields({
  line,
  onChange,
  label,
  invalid,
  compact = false,
}: {
  line: ProductLine;
  onChange: LineChange;
  label: string;
  invalid: boolean;
  /** One row per product, when there are several. */
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const switchId = useId();
  const price = (
    <div className="relative min-w-0 flex-1">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-t-muted">
        $
      </span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        value={line.priceAmount}
        aria-label={t("post.priceFor", { name: label })}
        aria-invalid={invalid}
        onChange={(e) => onChange("priceAmount", e.target.value)}
        placeholder="2,450"
        className={`${fieldClass} pl-7 pr-20 tabular-nums`}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-t-muted">
        USD / MT
      </span>
    </div>
  );
  const onRequest = (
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
  );

  return (
    <div className={compact ? "rounded-lg border border-t-border p-3" : undefined}>
      {compact && <p className="mb-2 truncate text-sm font-medium text-t-ink">{label}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {line.priceOnRequest ? (
          <p className="flex min-h-11 flex-1 items-center rounded-lg bg-t-bg px-3 text-sm text-t-muted">
            {t("post.buyersWillAsk")}
          </p>
        ) : (
          price
        )}
        {onRequest}
      </div>
    </div>
  );
}
