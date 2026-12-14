import {
  AddValue,
  Field,
  NumberInput,
  Options,
} from "@/features/dashboard/components/listing-alerts/form-controls";
import type { AlertDraft } from "@/features/dashboard/hooks/use-alert-draft";
import {
  productLabel,
  valueLabel,
  type UnitId,
  UNITS,
  withSelected,
} from "@/features/dashboard/lib/listing-alert-options";
import { fieldClass } from "@/features/marketplace/components/posting-form/form-field";
import {
  localName,
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_TRANSACTIONS,
} from "@/features/marketplace/data/commodity-taxonomy";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/** Step 2: what, where and how much. */
export function ProductStep({ form }: { form: AlertDraft }) {
  const { t } = useLanguage();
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
        label={t("common.category")}
        onClear={draft.categories.length ? () => setCategories([]) : undefined}
      >
        <Options
          options={CATEGORIES.map((category) => ({
            id: category.id,
            label: localName(category),
            count: market.categories.get(category.id) ?? 0,
          }))}
          selected={draft.categories}
          onToggle={toggleCategory}
          limit={Infinity}
        />
      </Field>

      <Field label={t("common.product")} onClear={draft.products.length ? clear("products") : undefined}>
        <Options
          options={withSelected(productOptions, draft.products).map((option) => ({
            ...option,
            label: productLabel(option.label),
          }))}
          selected={draft.products}
          onToggle={toggle("products")}
        />
        <AddValue
          label={t("al.addProduct")}
          placeholder={t("al.addProductPlaceholder")}
          onAdd={append("products")}
        />
      </Field>

      <Field
        label={coffeeOnly ? t("common.region") : t("filter.location")}
        onClear={draft.regions.length ? clear("regions") : undefined}
      >
        <Options
          options={withSelected(regionOptions, draft.regions).map((option) => ({
            ...option,
            label: valueLabel(option.label),
          }))}
          selected={draft.regions}
          onToggle={toggle("regions")}
        />
        <AddValue
          label={t("al.addLocation")}
          placeholder={t("al.addLocationPlaceholder")}
          onAdd={append("regions")}
        />
      </Field>

      {coffeeOnly ? (
        <>
          <Field label={t("ml.grade")} onClear={draft.grades.length ? clear("grades") : undefined}>
            <Options
              options={COFFEE_GRADES.map((grade) => ({ id: grade, label: grade }))}
              selected={draft.grades}
              onToggle={toggle("grades")}
            />
          </Field>
          <Field label={t("ml.process")} onClear={draft.processes.length ? clear("processes") : undefined}>
            <Options
              options={COFFEE_PROCESSES.map((process) => ({
                id: process.name,
                label: localName(process),
              }))}
              selected={draft.processes}
              onToggle={toggle("processes")}
            />
          </Field>
          <Field
            label={t("ml.transaction")}
            onClear={draft.transaction_types.length ? clear("transaction_types") : undefined}
          >
            <Options
              options={COFFEE_TRANSACTIONS.map((type) => ({
                id: type.name,
                label: localName(type),
              }))}
              selected={draft.transaction_types}
              onToggle={toggle("transaction_types")}
            />
          </Field>
        </>
      ) : null}

      <Field
        label={t("common.quantity")}
        hint={
          unit !== "quintal" && (payload.min_quantity !== null || payload.max_quantity !== null)
            ? t("al.savedAs", {
                range: [payload.min_quantity, payload.max_quantity]
                  .map((value) => (value === null ? t("al.any") : formatNumber(value)))
                  .join("–"),
              })
            : undefined
        }
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[1fr_auto_1fr_10rem]">
          <NumberInput
            label={t("al.minQuantity")}
            value={numbers.min_quantity}
            onChange={(value) => setNumbers((current) => ({ ...current, min_quantity: value }))}
            placeholder={t("filter.min")}
          />
          <span className="text-t-muted">–</span>
          <NumberInput
            label={t("al.maxQuantity")}
            value={numbers.max_quantity}
            onChange={(value) => setNumbers((current) => ({ ...current, max_quantity: value }))}
            placeholder={t("filter.max")}
          />
          <select
            aria-label={t("post.quantityUnit")}
            value={unit}
            onChange={(event) => changeUnit(event.target.value as UnitId)}
            className={cn(fieldClass, "col-span-3 sm:col-span-1")}
          >
            {UNITS.map((option) => (
              <option key={option.id} value={option.id}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </div>
      </Field>
    </div>
  );
}
