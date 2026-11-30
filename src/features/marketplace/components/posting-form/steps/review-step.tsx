import {
  getProductsForCategory,
  displayOrNA,
} from "@/features/marketplace/data/commodity-taxonomy";
import {
  categoryLabel,
  formatPrice,
  gradeDisplay,
  intentLabel,
  processLabel,
  regionLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { formatQuantity, type ListingDraft } from "@/features/marketplace/schemas/listing.schema";

import { fieldClass, FormField } from "../form-field";
import type { StepProps } from "./step-props";

export function ReviewStep({ draft, setField, error }: StepProps) {
  return (
    <div className="space-y-4">
      <FormField label="Image URL">
        <input
          value={draft.imageUrl}
          aria-invalid={Boolean(error && draft.imageUrl)}
          onChange={(e) => setField("imageUrl", e.target.value)}
          placeholder="Paste a product photo URL"
          className={fieldClass}
        />
      </FormField>
      <p className="text-xs text-t-muted">Optional · Use a square or landscape image.</p>

      <div className="rounded-xl border border-t-border bg-t-bg p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">Review</p>
        <DraftSummary draft={draft} />
      </div>
    </div>
  );
}

function DraftSummary({ draft }: { draft: ListingDraft }) {
  const product = draft.categoryId
    ? getProductsForCategory(draft.categoryId).find((p) => p.id === draft.productId)
    : undefined;
  const rows: [string, string][] = [
    ["Intent", draft.intent ? intentLabel(draft.intent) : "Not set"],
    ["Category", draft.categoryId ? categoryLabel(draft.categoryId) : "Not set"],
    ["Product", product?.name ?? "Not set"],
  ];
  if (draft.categoryId === "coffee") {
    rows.push(
      ["Region", draft.region ? regionLabel(draft.region) : "N/A"],
      ["Grade", gradeDisplay(draft.grade || undefined)],
      ["Process", draft.process ? processLabel(draft.process) : "N/A"],
      ["Transaction", draft.transaction ? transactionLabel(draft.transaction) : "N/A"],
    );
  }
  rows.push(["Quantity", displayOrNA(formatQuantity(draft.quantity, draft.quantityUnit))]);

  return (
    <dl className="mt-3 space-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-t-muted">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3">
        <dt className="text-t-muted">Price</dt>
        <dd className="font-semibold">
          {draft.priceOnRequest
            ? "Price on request"
            : formatPrice(draft.priceAmount ? Number(draft.priceAmount) : null, "MT")}
        </dd>
      </div>
    </dl>
  );
}
