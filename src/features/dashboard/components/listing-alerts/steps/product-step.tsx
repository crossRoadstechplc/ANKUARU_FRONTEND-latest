import {
  AddValue,
  Field,
  NumberInput,
  Options,
} from "@/features/dashboard/components/listing-alerts/form-controls";
import type { AlertDraft } from "@/features/dashboard/hooks/use-alert-draft";
import {
  productLabel,
  type UnitId,
  UNITS,
  withSelected,
} from "@/features/dashboard/lib/listing-alert-options";
import { fieldClass } from "@/features/marketplace/components/posting-form/form-field";
import {
  bilingual,
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_TRANSACTIONS,
} from "@/features/marketplace/data/commodity-taxonomy";
import { cn } from "@/shared/lib/utils";

/** Step 2: what, where and how much. */
export function ProductStep({ form }: { form: AlertDraft }) {
  const {
    draft,
    market,
    setCategories,
    toggleCategory,
    productOptions,
    regionOptions,
    coffeeOnly,
    toggle,
    clear,
    append,
    unit,
    changeUnit,
    numbers,
    setNumbers,
    payload,
  } = form;
  return (
    <div className="space-y-5">
      <Field
        label="Category"
        onClear={draft.categories.length ? () => setCategories([]) : undefined}
      >
        <Options
          options={CATEGORIES.map((category) => ({
            id: category.id,
            label: bilingual(category.name, category.nameAm),
            count: market.categories.get(category.id) ?? 0,
          }))}
          selected={draft.categories}
          onToggle={toggleCategory}
          limit={Infinity}
        />
      </Field>

      <Field label="Product" onClear={draft.products.length ? clear("products") : undefined}>
        <Options
          options={withSelected(productOptions, draft.products).map((option) => ({
            ...option,
            label: productLabel(option.label),
          }))}
          selected={draft.products}
          onToggle={toggle("products")}
        />
        <AddValue
          label="Add a product"
          placeholder="Not listed? Type a product"
          onAdd={append("products")}
        />
      </Field>

      <Field
        label={coffeeOnly ? "Region" : "Location"}
        onClear={draft.regions.length ? clear("regions") : undefined}
      >
        <Options
          options={withSelected(regionOptions, draft.regions)}
          selected={draft.regions}
          onToggle={toggle("regions")}
        />
        <AddValue
          label="Add a location"
          placeholder="Not listed? Type a place"
          onAdd={append("regions")}
        />
      </Field>

      {coffeeOnly ? (
        <>
          <Field label="Grade" onClear={draft.grades.length ? clear("grades") : undefined}>
            <Options
              options={COFFEE_GRADES.map((grade) => ({ id: grade, label: grade }))}
              selected={draft.grades}
              onToggle={toggle("grades")}
            />
          </Field>
          <Field label="Process" onClear={draft.processes.length ? clear("processes") : undefined}>
            <Options
              options={COFFEE_PROCESSES.map((process) => ({
                id: process.name,
                label: bilingual(process.name, process.nameAm),
              }))}
              selected={draft.processes}
              onToggle={toggle("processes")}
            />
          </Field>
          <Field
            label="Transaction"
            onClear={draft.transaction_types.length ? clear("transaction_types") : undefined}
          >
            <Options
              options={COFFEE_TRANSACTIONS.map((type) => ({
                id: type.name,
                label: bilingual(type.name, type.nameAm),
              }))}
              selected={draft.transaction_types}
              onToggle={toggle("transaction_types")}
            />
          </Field>
        </>
      ) : null}

      <Field
        label="Quantity"
        hint={
          unit !== "quintal" && (payload.min_quantity !== null || payload.max_quantity !== null)
            ? `Saved as ${[payload.min_quantity, payload.max_quantity]
                .map((value) => value ?? "any")
                .join("–")} quintals.`
            : undefined
        }
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[1fr_auto_1fr_10rem]">
          <NumberInput
            label="Minimum quantity"
            value={numbers.min_quantity}
            onChange={(value) => setNumbers((current) => ({ ...current, min_quantity: value }))}
            placeholder="Min"
          />
          <span className="text-t-muted">–</span>
          <NumberInput
            label="Maximum quantity"
            value={numbers.max_quantity}
            onChange={(value) => setNumbers((current) => ({ ...current, max_quantity: value }))}
            placeholder="Max"
          />
          <select
            aria-label="Quantity unit"
            value={unit}
            onChange={(event) => changeUnit(event.target.value as UnitId)}
            className={cn(fieldClass, "col-span-3 sm:col-span-1")}
          >
            {UNITS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </Field>
    </div>
  );
}
