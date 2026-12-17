import { useState, type ReactNode } from "react";

import {
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
  localName,
} from "@/features/marketplace/data/commodity-taxonomy";
import { unitLabel } from "@/features/marketplace/lib/commodity-labels";
import { CheckCircle2, ChevronUp, Copy, Pencil, Plus, Trash2 } from "lucide-react";

import {
  listingErrorProduct,
  MAX_PRODUCTS,
  QUANTITY_UNITS,
  type ListingDraft,
  type ProductLine,
} from "@/features/marketplace/schemas/listing.schema";

import { fieldClass, FormField, FormSection, StepHeader } from "../form-field";
import type { LineChange, StepProps } from "./step-props";
import { productName, ProductTerms } from "./product-terms";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * The products being posted: one card each, with "Add another product" for a
 * multi-product listing, and "Add another grade" to post the same product in
 * several grades. Each product becomes its own listing.
 */
export function ProductStep({
  draft,
  setField,
  setProductField,
  addProduct,
  addGrade,
  removeProduct,
  error,
}: StepProps) {
  const { t } = useLanguage();
  const extras = draft.extraProducts;
  const lines: ProductLine[] = [draft, ...extras];
  const multiple = extras.length > 0;
  const total = lines.length;
  // Which products are folded into a one-line summary. Coming back to this step
  // with several products, the finished ones start folded.
  const [collapsed, setCollapsed] = useState<boolean[]>(() =>
    lines.map((line) => lines.length > 1 && isComplete(line)),
  );
  const errorProduct = multiple ? listingErrorProduct(error) : undefined;

  const setOne = (index: number, value: boolean) =>
    setCollapsed((current) => {
      const next = lines.map((_, i) => current[i] ?? false);
      next[index] = value;
      return next;
    });

  const add = () => {
    // Fold every finished product so the new one gets the room.
    setCollapsed([...lines.map(isComplete), false]);
    addProduct();
  };

  const copyGrade = (index: number) => {
    // Fold the finished products; the new grade opens right after its product.
    const next = lines.map(isComplete);
    next.splice(index + 1, 0, false);
    setCollapsed(next);
    addGrade?.(index);
  };

  const remove = (extraIndex: number) => {
    setCollapsed((current) => current.filter((_, i) => i !== extraIndex + 1));
    removeProduct(extraIndex);
  };

  return (
    <div className="space-y-4">
      <StepHeader title={t("post.product")} />
      {lines.map((line, index) => {
        const first = index === 0;
        const change: LineChange = first
          ? // The first product's fields live on the draft itself.
            (setField as LineChange)
          : (key, value) => setProductField(index - 1, key, value);
        const lineError = !multiple ? error : errorProduct === index + 1 ? error : "";
        // A product with a problem is always shown open.
        const folded = multiple && Boolean(collapsed[index]) && !lineError && isComplete(line);
        return (
          <ProductCard
            key={index}
            title={multiple ? t("post.productN", { n: index + 1 }) : undefined}
            line={line}
            folded={folded}
            canFinish={multiple && isComplete(line)}
            onToggle={(value) => setOne(index, value)}
            onRemove={first ? undefined : () => remove(index - 1)}
          >
            <ProductFields line={line} onChange={change} error={lineError} />
            {addGrade && line.categoryId === "coffee" && line.productId && total < MAX_PRODUCTS && (
              <button
                type="button"
                onClick={() => copyGrade(index)}
                className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-t-border px-3 text-xs font-semibold text-t-ink transition hover:border-t-primary hover:bg-t-primary/5 hover:text-t-primary"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
                {t("post.addGrade")}
              </button>
            )}
          </ProductCard>
        );
      })}
      {total < MAX_PRODUCTS ? (
        <button
          type="button"
          onClick={add}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-t-border text-sm font-medium text-t-ink transition hover:border-t-primary hover:bg-t-primary/5 hover:text-t-primary"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {t("post.addProduct")}
        </button>
      ) : (
        <p className="text-center text-xs text-t-muted">
          {t("post.maxProducts", { max: MAX_PRODUCTS })}
        </p>
      )}
    </div>
  );
}

/** A product counts as filled in once its category and product are chosen. */
function isComplete(line: ProductLine) {
  return Boolean(line.categoryId && line.productId);
}

/** One line describing a filled-in product, e.g. "Coffee · Grade 1 · Sidama · 20 MT". */
function useProductSummary(line: ProductLine) {
  const { t } = useLanguage();
  const category = CATEGORIES.find((c) => c.id === line.categoryId);
  const parts: string[] = [];
  if (category) parts.push(localName(category));
  if (line.categoryId === "coffee") {
    if (line.grade) parts.push(line.grade);
    const region = COFFEE_REGIONS.find((r) => r.id === line.region);
    if (region) parts.push(t(region.key));
    const process = COFFEE_PROCESSES.find((p) => p.id === line.process);
    if (process) parts.push(localName(process));
  }
  parts.push(
    Number(line.quantity) > 0
      ? `${formatNumber(Number(line.quantity))} ${unitLabel(line.quantityUnit)}`
      : t("post.quantityNotSet"),
  );
  return parts.join(" · ");
}

function ProductCard({
  title,
  line,
  folded,
  canFinish,
  onToggle,
  onRemove,
  children,
}: {
  title?: string | undefined;
  line: ProductLine;
  folded: boolean;
  canFinish: boolean;
  onToggle: (folded: boolean) => void;
  onRemove?: (() => void) | undefined;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const summary = useProductSummary(line);
  if (!title) return <div>{children}</div>;
  const name = isComplete(line) ? productName(line, 0) : title;
  return (
    <fieldset className="overflow-hidden rounded-xl border border-t-border">
      <legend className="sr-only">{title}</legend>
      <div
        className={`flex items-center justify-between gap-2 bg-t-bg px-4 py-2.5 ${folded ? "" : "border-b border-t-border"}`}
      >
        {folded ? (
          <button
            type="button"
            onClick={() => onToggle(false)}
            aria-expanded={false}
            aria-label={t("post.editNamed", { name })}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-t-ink">
                {title} · {name}
              </span>
              <span className="block truncate text-xs text-t-muted">{summary}</span>
            </span>
          </button>
        ) : (
          <p className="text-sm font-semibold text-t-ink" aria-hidden>
            {title}
          </p>
        )}
        <div className="flex shrink-0 items-center gap-1">
          {folded ? (
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-expanded={false}
              aria-label={t("post.editNamed", { name })}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-t-ink transition-colors hover:bg-t-primary/10 hover:text-t-primary"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              {t("common.edit")}
            </button>
          ) : (
            canFinish && (
              <button
                type="button"
                onClick={() => onToggle(true)}
                aria-expanded
                aria-label={t("post.doneNamed", { name })}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-t-ink transition-colors hover:bg-t-primary/10 hover:text-t-primary"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden />
                {t("common.done")}
              </button>
            )
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={t("post.removeNamed", { name: title })}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-t-muted transition-colors hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              {t("post.remove")}
            </button>
          )}
        </div>
      </div>
      {!folded && <div className="p-4">{children}</div>}
    </fieldset>
  );
}

/** Category, product, coffee details, quantity, price, availability and description of one product. */
function ProductFields({
  line: draft,
  onChange: setField,
  error,
}: {
  line: ProductLine;
  onChange: LineChange;
  error: string;
}) {
  const { t } = useLanguage();
  const products = draft.categoryId ? getProductsForCategory(draft.categoryId) : [];

  return (
    <div className="space-y-5">
      <FormSection title={t("post.commodity")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t("post.category")} required>
            <select
              value={draft.categoryId}
              aria-invalid={Boolean(error && !draft.categoryId)}
              onChange={(e) => setField("categoryId", e.target.value as ListingDraft["categoryId"])}
              className={fieldClass}
            >
              <option value="">{t("post.selectCategory")}</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {localName(c)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label={t("post.product")} required>
            <select
              value={draft.productId}
              disabled={!draft.categoryId}
              aria-invalid={Boolean(error && !draft.productId)}
              onChange={(e) => setField("productId", e.target.value)}
              className={fieldClass}
            >
              <option value="">{t("post.selectProduct")}</option>
              {products.map((p) => (
                <option key={`${p.categoryId}-${p.id}`} value={p.id}>
                  {localName(p)}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </FormSection>
      {draft.categoryId === "coffee" && (
        <FormSection title={t("post.coffeeSpec")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <OptionSelect
              label={t("post.grade")}
              value={draft.grade}
              invalid={!draft.grade && error.includes("validation.gradeRequired")}
              options={COFFEE_GRADES.map((g) => ({ id: g, label: g }))}
              onChange={(value) => setField("grade", value as ListingDraft["grade"])}
            />
            <OptionSelect
              label={t("post.region")}
              value={draft.region}
              options={COFFEE_REGIONS.map((r) => ({ id: r.id, label: t(r.key) }))}
              onChange={(value) => setField("region", value as ListingDraft["region"])}
            />
            <OptionSelect
              label={t("post.process")}
              value={draft.process}
              options={COFFEE_PROCESSES.map((p) => ({ id: p.id, label: localName(p) }))}
              onChange={(value) => setField("process", value as ListingDraft["process"])}
            />
            <OptionSelect
              label={t("post.transaction")}
              value={draft.transaction}
              options={COFFEE_TRANSACTIONS.map((item) => ({ id: item.id, label: localName(item) }))}
              onChange={(value) => setField("transaction", value as ListingDraft["transaction"])}
            />
          </div>
        </FormSection>
      )}
      <FormSection title={t("post.volume")}>
        <FormField label={t("post.quantity")} hint={t("post.optional")}>
          <div className="flex gap-2">
            <input
              value={draft.quantity}
              onChange={(e) => setField("quantity", e.target.value)}
              inputMode="decimal"
              placeholder={t("post.quantityPlaceholder")}
              aria-label={t("post.quantityAmount")}
              aria-invalid={Boolean(error && draft.quantity && !(Number(draft.quantity) > 0))}
              className={`${fieldClass} min-w-0 flex-1`}
            />
            <select
              value={draft.quantityUnit}
              onChange={(e) =>
                setField("quantityUnit", e.target.value as ListingDraft["quantityUnit"])
              }
              aria-label={t("post.quantityUnit")}
              className={`${fieldClass} w-32 shrink-0 sm:w-36`}
            >
              {QUANTITY_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unitLabel(unit)}
                </option>
              ))}
            </select>
          </div>
        </FormField>
      </FormSection>
      <ProductTerms line={draft} onChange={setField} error={error} />
      <FormSection title={t("post.description")}>
        <textarea
          value={draft.description}
          onChange={(e) => setField("description", e.target.value)}
          rows={4}
          aria-label={t("post.description")}
          placeholder={t("post.descriptionPlaceholder")}
          className={`${fieldClass} min-h-[7rem] resize-y leading-6`}
        />
      </FormSection>
    </div>
  );
}

function OptionSelect({
  label,
  value,
  options,
  onChange,
  invalid = false,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <FormField label={label}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={fieldClass}
      >
        <option value="">{t("post.notSpecified")}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
