import {
  bilingual,
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
} from "@/features/marketplace/data/commodity-taxonomy";
import { QUANTITY_UNITS, type ListingDraft } from "@/features/marketplace/schemas/listing.schema";

import { fieldClass, FormField } from "../form-field";
import type { StepProps } from "./step-props";

export function ProductStep({ draft, setField, error }: StepProps) {
  const products = draft.categoryId ? getProductsForCategory(draft.categoryId) : [];

  return (
    <div className="space-y-4">
      <FormField label="Category *">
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
      <FormField label="Product *">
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
      {draft.categoryId === "coffee" && (
        <>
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
        </>
      )}
      <FormField label="Quantity" hint="Optional">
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
    <FormField label={label} hint="Optional">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={fieldClass}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
