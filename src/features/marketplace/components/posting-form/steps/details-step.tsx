import { useId } from "react";

import { getProductsForCategory } from "@/features/marketplace/data/commodity-taxonomy";
import type { ProductLine } from "@/features/marketplace/schemas/listing.schema";

import { Switch } from "@/shared/components/ui/switch";

import { fieldClass, FormField, FormSection, StepHeader } from "../form-field";
import type { LineChange, StepProps } from "./step-props";

/** The product's name for labels, e.g. "Yirgacheffe", or "Product 2" before one is chosen. */
export function productName(line: ProductLine, index: number) {
  const product = line.categoryId
    ? getProductsForCategory(line.categoryId).find((item) => item.id === line.productId)
    : undefined;
  return product?.name ?? `Product ${index + 1}`;
}

/** Price per product, then the availability and description every product shares. */
export function DetailsStep({ draft, setField, setProductField, error }: StepProps) {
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
      <StepHeader
        title="Pricing and terms"
        description="Set your price and when the product is available. Counterparties see this on the listing."
      />
      <FormSection
        title="Price"
        description={multiple ? "USD per metric tonne, for each product." : "USD per metric tonne."}
      >
        {multiple ? (
          <div className="space-y-3">
            {lines.map(({ line, change }, index) => (
              <PriceFields
                key={index}
                line={line}
                onChange={change}
                label={productName(line, index)}
                invalid={Boolean(error.startsWith(`Product ${index + 1}:`) && line.priceAmount)}
                compact
              />
            ))}
          </div>
        ) : (
          <PriceFields
            line={draft}
            onChange={setFirst}
            label="Price"
            invalid={Boolean(error && draft.priceAmount)}
          />
        )}
      </FormSection>
      <FormSection title="Availability and notes">
        <FormField
          label="Available from"
          hint={multiple ? "Applies to all products" : "Optional"}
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
          label="Description"
          hint={multiple ? "Applies to all products" : "Optional"}
          help="Include delivery terms, packaging, certifications or anything a buyer should know."
        >
          <textarea
            value={draft.description}
            onChange={(e) => setField("description", e.target.value)}
            rows={4}
            placeholder="e.g. FOB Djibouti, 60 kg jute bags, ready for inspection in Addis Ababa."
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
        aria-label={`Price for ${label}, USD per metric tonne`}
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
      Price on request
    </label>
  );

  return (
    <div className={compact ? "rounded-lg border border-t-border p-3" : undefined}>
      {compact && <p className="mb-2 truncate text-sm font-medium text-t-ink">{label}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {line.priceOnRequest ? (
          <p className="flex min-h-11 flex-1 items-center rounded-lg bg-t-bg px-3 text-sm text-t-muted">
            Buyers will ask you for a price
          </p>
        ) : (
          price
        )}
        {onRequest}
      </div>
    </div>
  );
}
