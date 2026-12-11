import type { ReactNode } from "react";

import {
  bilingual,
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
} from "@/features/marketplace/data/commodity-taxonomy";
import { Plus, Trash2 } from "lucide-react";

import {
  MAX_PRODUCTS,
  QUANTITY_UNITS,
  type ListingDraft,
  type ProductLine,
} from "@/features/marketplace/schemas/listing.schema";

import { fieldClass, FormField, FormSection, StepHeader } from "../form-field";
import type { LineChange, StepProps } from "./step-props";

/**
 * The products being posted: one card each, with "Add another product" for a
 * multi-product listing. Each product becomes its own listing.
 */
export function ProductStep({
  draft,
  setField,
  setProductField,
  addProduct,
  removeProduct,
  error,
}: StepProps) {
  const extras = draft.extraProducts;
  const multiple = extras.length > 0;
  const total = extras.length + 1;
  return (
    <div className="space-y-4">
      <StepHeader
        title="Product"
        description={
          multiple
            ? "Each product is posted as its own listing and shares the price details and description from the next step."
            : "Describe what you are listing. Specific details help serious counterparties find you."
        }
      />
      <ProductCard title={multiple ? "Product 1" : undefined}>
        <ProductFields
          line={draft}
          // The first product's fields live on the draft itself.
          onChange={setField as LineChange}
          error={multiple && !error.startsWith("Product 1:") ? "" : error}
        />
      </ProductCard>
      {extras.map((line, index) => (
        <ProductCard
          key={index}
          title={`Product ${index + 2}`}
          onRemove={() => removeProduct(index)}
        >
          <ProductFields
            line={line}
            onChange={(key, value) => setProductField(index, key, value)}
            error={error.startsWith(`Product ${index + 2}:`) ? error : ""}
          />
        </ProductCard>
      ))}
      {total < MAX_PRODUCTS ? (
        <button
          type="button"
          onClick={addProduct}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-t-border text-sm font-medium text-t-ink transition hover:border-t-primary hover:bg-t-primary/5 hover:text-t-primary"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add another product
        </button>
      ) : (
        <p className="text-center text-xs text-t-muted">
          You can post up to {MAX_PRODUCTS} products at once.
        </p>
      )}
    </div>
  );
}

function ProductCard({
  title,
  onRemove,
  children,
}: {
  title?: string | undefined;
  onRemove?: () => void;
  children: ReactNode;
}) {
  if (!title) return <div>{children}</div>;
  return (
    <fieldset className="overflow-hidden rounded-xl border border-t-border">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-center justify-between gap-2 border-b border-t-border bg-t-bg px-4 py-2.5">
        <p className="text-sm font-semibold text-t-ink" aria-hidden>
          {title}
        </p>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${title.toLowerCase()}`}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-t-muted transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Remove
          </button>
        )}
      </div>
      <div className="p-4">{children}</div>
    </fieldset>
  );
}

/** Category, product, coffee details and quantity of one product. */
function ProductFields({
  line: draft,
  onChange: setField,
  error,
}: {
  line: ProductLine;
  onChange: LineChange;
  error: string;
}) {
  const products = draft.categoryId ? getProductsForCategory(draft.categoryId) : [];

  return (
    <div className="space-y-5">
      <FormSection title="Commodity">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Category" required>
            <select
              value={draft.categoryId}
              aria-invalid={Boolean(error && !draft.categoryId)}
              onChange={(e) => setField("categoryId", e.target.value as ListingDraft["categoryId"])}
              className={fieldClass}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {bilingual(c.name, c.nameAm)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Product" required>
            <select
              value={draft.productId}
              disabled={!draft.categoryId}
              aria-invalid={Boolean(error && !draft.productId)}
              onChange={(e) => setField("productId", e.target.value)}
              className={fieldClass}
            >
              <option value="">Select product</option>
              {products.map((p) => (
                <option key={`${p.categoryId}-${p.id}`} value={p.id}>
                  {p.nameAm ? bilingual(p.name, p.nameAm) : p.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </FormSection>
      {draft.categoryId === "coffee" && (
        <FormSection
          title="Coffee specification"
          description="Optional, but buyers filter by these."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <OptionSelect
              label="Grade"
              value={draft.grade}
              options={COFFEE_GRADES.map((g) => ({ id: g, label: g }))}
              onChange={(value) => setField("grade", value as ListingDraft["grade"])}
            />
            <OptionSelect
              label="Region"
              value={draft.region}
              options={COFFEE_REGIONS.map((r) => ({ id: r.id, label: r.name }))}
              onChange={(value) => setField("region", value as ListingDraft["region"])}
            />
            <OptionSelect
              label="Process"
              value={draft.process}
              options={COFFEE_PROCESSES.map((p) => ({
                id: p.id,
                label: bilingual(p.name, p.nameAm),
              }))}
              onChange={(value) => setField("process", value as ListingDraft["process"])}
            />
            <OptionSelect
              label="Transaction"
              value={draft.transaction}
              options={COFFEE_TRANSACTIONS.map((t) => ({
                id: t.id,
                label: bilingual(t.name, t.nameAm),
              }))}
              onChange={(value) => setField("transaction", value as ListingDraft["transaction"])}
            />
          </div>
        </FormSection>
      )}
      <FormSection title="Volume">
        <FormField label="Quantity" hint="Optional" help="Leave blank if the volume is flexible.">
          <div className="flex gap-2">
            <input
              value={draft.quantity}
              onChange={(e) => setField("quantity", e.target.value)}
              inputMode="decimal"
              placeholder="e.g. 500"
              aria-label="Quantity amount"
              aria-invalid={Boolean(error && draft.quantity && !(Number(draft.quantity) > 0))}
              className={`${fieldClass} min-w-0 flex-1`}
            />
            <select
              value={draft.quantityUnit}
              onChange={(e) =>
                setField("quantityUnit", e.target.value as ListingDraft["quantityUnit"])
              }
              aria-label="Quantity unit"
              className={`${fieldClass} w-32 shrink-0 sm:w-36`}
            >
              {QUANTITY_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>
        </FormField>
      </FormSection>
    </div>
  );
}

function OptionSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <FormField label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={fieldClass}>
        <option value="">Not specified</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
