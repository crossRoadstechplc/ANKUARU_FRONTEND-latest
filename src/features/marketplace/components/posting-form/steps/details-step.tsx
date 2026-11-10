import { fieldClass, FormField } from "../form-field";
import type { StepProps } from "./step-props";

export function DetailsStep({ draft, setField, error }: StepProps) {
  return (
    <div className="space-y-4">
      <label className="flex min-h-12 items-center gap-3 rounded-xl border border-t-border px-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={draft.priceOnRequest}
          onChange={(e) => setField("priceOnRequest", e.target.checked)}
          className="h-4 w-4 accent-[var(--t-primary)]"
        />
        Price on request
      </label>
      {!draft.priceOnRequest && (
        <FormField label="Price (USD / MT)">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={draft.priceAmount}
            aria-invalid={Boolean(error && draft.priceAmount)}
            onChange={(e) => setField("priceAmount", e.target.value)}
            placeholder="e.g. 2450"
            className={fieldClass}
          />
        </FormField>
      )}
      <FormField label="Available from">
        <input
          type="date"
          value={draft.availableFrom}
          onChange={(e) => setField("availableFrom", e.target.value)}
          className={fieldClass}
        />
      </FormField>
      <FormField label="Description">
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
