import type { SellerVerification } from "@/features/dashboard/api/alerts.api";
import {
  Field,
  NumberInput,
  Options,
} from "@/features/dashboard/components/listing-alerts/form-controls";
import type { AlertDraft } from "@/features/dashboard/hooks/use-alert-draft";
import { SELLERS } from "@/features/dashboard/lib/listing-alert-options";
import { fieldClass, FormField } from "@/features/marketplace/components/posting-form/form-field";
import { cn } from "@/shared/lib/utils";

/** Step 3: price, who posted it, and a keyword. */
export function DetailsStep({ form }: { form: AlertDraft }) {
  const { draft, set, numbers, setNumbers } = form;
  return (
    <div className="space-y-5">
      <Field label="Price range">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[7rem_1fr_auto_1fr]">
          <select
            aria-label="Price currency"
            value={draft.price_currency ?? "USD"}
            onChange={(event) => set("price_currency", event.target.value as "USD" | "ETB")}
            className={cn(fieldClass, "col-span-3 sm:col-span-1")}
          >
            <option value="USD">USD</option>
            <option value="ETB">ETB</option>
          </select>
          <NumberInput
            label="Minimum price"
            value={numbers.min_price}
            onChange={(value) => setNumbers((current) => ({ ...current, min_price: value }))}
            placeholder="Min"
          />
          <span className="text-t-muted">–</span>
          <NumberInput
            label="Maximum price"
            value={numbers.max_price}
            onChange={(value) => setNumbers((current) => ({ ...current, max_price: value }))}
            placeholder="Max"
          />
        </div>
      </Field>

      <Field label="Posted by">
        <Options
          options={SELLERS}
          selected={[draft.seller_verification]}
          onToggle={(id) => set("seller_verification", id as SellerVerification)}
        />
      </Field>

      <FormField label="Keyword">
        <input
          maxLength={100}
          value={draft.keyword ?? ""}
          onChange={(event) => set("keyword", event.target.value)}
          placeholder="e.g. organic, export grade, Jimma station"
          className={fieldClass}
        />
      </FormField>
    </div>
  );
}
