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
import { useLanguage } from "@/shared/i18n/use-language";

/** Step 3: price, who posted it, and a keyword. */
export function DetailsStep({ form }: { form: AlertDraft }) {
  const { t } = useLanguage();
  const { draft, set, numbers, setNumbers } = form;
  return (
    <div className="space-y-5">
      <Field label={t("al.priceRange")}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[7rem_1fr_auto_1fr]">
          <select
            aria-label={t("al.priceCurrency")}
            value={draft.price_currency ?? "USD"}
            onChange={(event) => set("price_currency", event.target.value as "USD" | "ETB")}
            className={cn(fieldClass, "col-span-3 sm:col-span-1")}
          >
            <option value="USD">USD</option>
            <option value="ETB">ETB</option>
          </select>
          <NumberInput
            label={t("al.minPrice")}
            value={numbers.min_price}
            onChange={(value) => setNumbers((current) => ({ ...current, min_price: value }))}
            placeholder={t("filter.min")}
          />
          <span className="text-t-muted">–</span>
          <NumberInput
            label={t("al.maxPrice")}
            value={numbers.max_price}
            onChange={(value) => setNumbers((current) => ({ ...current, max_price: value }))}
            placeholder={t("filter.max")}
          />
        </div>
      </Field>

      <Field label={t("al.postedBy")}>
        <Options
          options={SELLERS.map((seller) => ({ id: seller.id, label: t(seller.label) }))}
          selected={[draft.seller_verification]}
          onToggle={(id) => set("seller_verification", id as SellerVerification)}
        />
      </Field>

      <FormField label={t("al.keyword")}>
        <input
          maxLength={100}
          value={draft.keyword ?? ""}
          onChange={(event) => set("keyword", event.target.value)}
          placeholder={t("al.keywordPlaceholder")}
          className={fieldClass}
        />
      </FormField>
    </div>
  );
}
