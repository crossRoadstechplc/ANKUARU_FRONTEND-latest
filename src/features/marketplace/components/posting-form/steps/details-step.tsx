import { getProductsForCategory } from "@/features/marketplace/data/commodity-taxonomy";
import type { ProductLine } from "@/features/marketplace/schemas/listing.schema";

import { fieldClass, FormField } from "../form-field";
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
    <div className="space-y-4">
      {multiple ? (
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-t-ink">Price per product (USD / MT)</legend>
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
        </fieldset>
      ) : (
        <PriceFields
          line={draft}
          onChange={setFirst}
          label="Price (USD / MT)"
          invalid={Boolean(error && draft.priceAmount)}
        />
      )}
      <FormField label="Available from" hint={multiple ? "All products" : undefined}>
        <input
          type="date"
          value={draft.availableFrom}
          onChange={(e) => setField("availableFrom", e.target.value)}
          className={fieldClass}
        />
      </FormField>
      <FormField label="Description" hint={multiple ? "All products" : undefined}>
        <textarea
          value={draft.description}
          onChange={(e) => setField("description", e.target.value)}
          rows={4}
          placeholder="Short commercial note for counterparties…"
          className={`${fieldClass} min-h-[6rem] resize-y`}
        />
      </FormField>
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
  const onRequest = (
    <label
      className={
        compact
          ? "flex shrink-0 items-center gap-2 text-xs font-medium text-t-muted"
          : "flex min-h-12 items-center gap-3 rounded-xl border border-t-border px-3 text-sm font-medium"
      }
    >
      <input
        type="checkbox"
        checked={line.priceOnRequest}
        onChange={(e) => onChange("priceOnRequest", e.target.checked)}
        className="h-4 w-4 accent-[var(--t-primary)]"
      />
      {compact ? "On request" : "Price on request"}
    </label>
  );
  const price = (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      value={line.priceAmount}
      aria-label={compact ? `Price for ${label}` : undefined}
      aria-invalid={invalid}
      onChange={(e) => onChange("priceAmount", e.target.value)}
      placeholder="e.g. 2450"
      className={compact ? `${fieldClass} min-w-0 flex-1` : fieldClass}
    />
  );

  if (compact) {
    return (
      <div className="rounded-xl border border-t-border p-3">
        <p className="mb-2 truncate text-sm font-medium text-t-ink">{label}</p>
        <div className="flex items-center gap-3">
          {line.priceOnRequest ? (
            <p className="flex-1 text-sm text-t-muted">Price on request</p>
          ) : (
            price
          )}
          {onRequest}
        </div>
      </div>
    );
  }
  return (
    <>
      {onRequest}
      {!line.priceOnRequest && <FormField label={label}>{price}</FormField>}
    </>
  );
}
