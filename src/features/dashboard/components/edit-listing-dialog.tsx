import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState, type ReactNode } from "react";

import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { productName } from "@/features/dashboard/hooks/use-trader-desk";
import { updateMyListing, type ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { latestExpiryKey, todayKey } from "@/features/marketplace/schemas/listing.schema";
import { PhotoField } from "@/features/marketplace/components/posting-form/steps/review-step";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import type { CategoryId } from "@/features/marketplace/types/commodity";
import { useSession } from "@/features/auth/hooks/use-session";
import {
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
  localName,
} from "@/features/marketplace/data/commodity-taxonomy";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

type Values = {
  intent: "buy" | "sell";
  category: string;
  product: string;
  quantity: string;
  price_amount: string;
  price_currency: string;
  available_from: string;
  expires_at: string;
  region: string;
  grade: string;
  process: string;
  transaction_type: string;
  image_url: string;
  description: string;
};

const valuesOf = (listing: ListingRecord): Values => ({
  intent: listing.intent,
  category: listing.category,
  product: listing.product,
  quantity: listing.quantity ?? "",
  price_amount: listing.price_amount == null ? "" : String(listing.price_amount),
  price_currency: listing.price_currency || "ETB",
  available_from: listing.available_from ?? "",
  expires_at: listing.expires_at ?? "",
  region: listing.region ?? "",
  grade: listing.grade ?? "",
  process: listing.process ?? "",
  transaction_type: listing.transaction_type ?? "",
  image_url: listing.image_url ?? "",
  description: listing.description ?? "",
});

/** What happens to the listing when saved, said before the owner saves. */
function saveEffect(status: string): MessageKey {
  if (status === "Draft") return "edl.effectDraft";
  if (status === "Active" || status === "Closing Soon") return "edl.effectLive";
  return "edl.effectReview";
}

/** Edits everything on a listing: side, commodity, terms, details and photo. */
export function EditListingDialog({
  listing,
  open,
  onOpenChange,
  onSaved,
}: {
  listing: ListingRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (listing: ListingRecord) => void;
}) {
  const { t, tx } = useLanguage();
  const [values, setValues] = useState<Values>(() => valuesOf(listing));
  const [problem, setProblem] = useState<MessageKey | "">("");
  const queryClient = useQueryClient();
  const coffee = values.category === "coffee";
  const role = useSession().user?.role;
  // Only the sides the account's role allows, plus the listing's own.
  const sides = (["buy", "sell"] as const).filter(
    (side) =>
      side === listing.intent ||
      !role ||
      role === "both" ||
      (side === "buy" ? role === "buyer" : role === "seller"),
  );
  const products = values.category ? getProductsForCategory(values.category as CategoryId) : [];

  // Start from the saved listing each time the dialog opens.
  useEffect(() => {
    if (open) {
      setValues(valuesOf(listing));
      setProblem("");
    }
  }, [open, listing]);

  const save = useMutation({
    mutationFn: () => {
      const price = values.price_amount.trim();
      return updateMyListing(listing.id, {
        intent: values.intent,
        category: values.category,
        product: values.product,
        quantity: values.quantity,
        price_amount: price === "" ? null : Number(price),
        price_currency: values.price_currency,
        available_from: values.available_from,
        expires_at: values.expires_at,
        region: values.region,
        grade: values.grade,
        process: values.process,
        transaction_type: values.transaction_type,
        image_url: values.image_url,
        description: values.description,
      });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
      await queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
      await queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
      onSaved(saved);
      onOpenChange(false);
    },
  });

  const set = (key: keyof Values) => (value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setProblem("");
  };

  /** A new category clears the product and the coffee-only details; a one-product category picks it. */
  const setCategory = (category: string) => {
    const options = category ? getProductsForCategory(category as CategoryId) : [];
    setValues((current) => ({
      ...current,
      category,
      product: options.length === 1 ? (options[0]?.id ?? "") : "",
      ...(category === "coffee" ? {} : { grade: "", process: "", transaction_type: "" }),
      ...(category !== current.category ? { region: "" } : {}),
    }));
    setProblem("");
  };

  const submit = () => {
    if (!values.category) {
      setProblem("validation.chooseCategory");
      return;
    }
    if (!values.product) {
      setProblem("validation.chooseProduct");
      return;
    }
    const price = values.price_amount.trim();
    if (price !== "" && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      setProblem("edl.priceInvalid");
      return;
    }
    if (values.image_url.trim() && !/^https?:\/\//i.test(values.image_url.trim())) {
      setProblem("edl.photoInvalid");
      return;
    }
    save.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital trader-console flex max-h-[90dvh] max-w-2xl flex-col gap-0 border-t-border bg-t-surface p-0 text-t-ink">
        <DialogHeader className="shrink-0 border-b border-t-border p-5 pr-12 text-left">
          <DialogTitle>{t("edl.title", { name: productName(listing) })}</DialogTitle>
          <DialogDescription className="text-t-muted">
            {listing.reference} ·{" "}
            {values.intent === "buy" ? t("dash.buyRequest") : t("dash.sellOffer")}.{" "}
            {t(saveEffect(listing.status))}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
            <Field label={t("post.intent")}>
              {(id) => (
                <select
                  id={id}
                  value={values.intent}
                  onChange={(event) => set("intent")(event.target.value)}
                  className={wsInput}
                >
                  {sides.map((side) => (
                    <option key={side} value={side}>
                      {side === "buy" ? t("dash.buyRequest") : t("dash.sellOffer")}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={t("post.category")}>
              {(id) => (
                <select
                  id={id}
                  value={values.category}
                  onChange={(event) => setCategory(event.target.value)}
                  className={wsInput}
                >
                  {/* Keep a stored category the list no longer offers. */}
                  {!CATEGORIES.some((c) => c.id === values.category) && (
                    <option value={values.category}>
                      {values.category || t("post.selectCategory")}
                    </option>
                  )}
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {localName(c)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={t("post.product")}>
              {(id) => (
                <select
                  id={id}
                  value={values.product}
                  onChange={(event) => set("product")(event.target.value)}
                  className={wsInput}
                >
                  <option value="">{t("post.selectProduct")}</option>
                  {/* A retired product stays on the listing until another is picked. */}
                  {values.product && !products.some((p) => p.id === values.product) && (
                    <option value={values.product}>{productName(listing)}</option>
                  )}
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {localName(p)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={t("common.quantity")} hint={t("edl.quantityHint")}>
              {(id) => (
                <input
                  id={id}
                  value={values.quantity}
                  onChange={(event) => set("quantity")(event.target.value)}
                  className={wsInput}
                />
              )}
            </Field>
            <Field label={t("ml.availableFrom")}>
              {(id) => (
                <input
                  id={id}
                  type="date"
                  value={values.available_from}
                  onChange={(event) => set("available_from")(event.target.value)}
                  className={wsInput}
                />
              )}
            </Field>
            <Field label={t("post.expiresAt")}>
              {(id) => (
                <input
                  id={id}
                  type="date"
                  min={todayKey()}
                  max={latestExpiryKey()}
                  value={values.expires_at}
                  onChange={(event) => set("expires_at")(event.target.value)}
                  className={wsInput}
                />
              )}
            </Field>
            <Field label={t("common.price")} hint={t("edl.priceHint")}>
              {(id) => (
                <input
                  id={id}
                  inputMode="decimal"
                  value={values.price_amount}
                  onChange={(event) => set("price_amount")(event.target.value)}
                  className={wsInput}
                />
              )}
            </Field>
            <Field label={t("edl.currency")}>
              {(id) => (
                <select
                  id={id}
                  value={values.price_currency}
                  onChange={(event) => set("price_currency")(event.target.value)}
                  className={wsInput}
                >
                  {/* ETB or USD; an older listing keeps its own currency as a choice. */}
                  {[...new Set(["ETB", "USD", listing.price_currency || "ETB"])].map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              )}
            </Field>
            {coffee ? (
              <>
                <Choice
                  label={t("edl.origin")}
                  value={values.region}
                  onChange={set("region")}
                  options={COFFEE_REGIONS.map((region) => [region.id, t(region.key)])}
                />
                <Choice
                  label={t("ml.grade")}
                  value={values.grade}
                  onChange={set("grade")}
                  options={COFFEE_GRADES.map((grade) => [grade, t("edl.gradeN", { grade })])}
                />
                <Choice
                  label={t("edl.processing")}
                  value={values.process}
                  onChange={set("process")}
                  options={COFFEE_PROCESSES.map((process) => [process.id, localName(process)])}
                />
                <Choice
                  label={t("edl.tradeType")}
                  value={values.transaction_type}
                  onChange={set("transaction_type")}
                  options={COFFEE_TRANSACTIONS.map((type) => [type.id, localName(type)])}
                />
              </>
            ) : (
              <Field label={t("edl.origin")}>
                {(id) => (
                  <input
                    id={id}
                    value={values.region}
                    onChange={(event) => set("region")(event.target.value)}
                    className={wsInput}
                  />
                )}
              </Field>
            )}
            <div className="sm:col-span-2">
              <p className="mb-1.5 block text-sm font-medium">{t("post.photo")}</p>
              <PhotoField
                value={values.image_url}
                invalid={problem === "edl.photoInvalid"}
                onChange={set("image_url")}
                fallback={listingFallback({
                  id: listing.id,
                  categoryId: values.category,
                  productId: values.product,
                })}
              />
            </div>
            <div className="sm:col-span-2">
              <Field label={t("common.description")}>
                {(id) => (
                  <textarea
                    id={id}
                    rows={4}
                    maxLength={4000}
                    value={values.description}
                    onChange={(event) => set("description")(event.target.value)}
                    className={`${wsInput} h-auto py-2`}
                  />
                )}
              </Field>
            </div>
          </div>
          <div className="shrink-0 space-y-3 border-t border-t-border p-4">
            {(problem || save.error) && (
              <p role="alert" className="text-sm font-medium text-red-700">
                {problem ? t(problem) : tx(save.error?.message ?? "")}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className={wsButton.default}
              >
                {t("common.cancel")}
              </button>
              <button type="submit" disabled={save.isPending} className={wsButton.primary}>
                {save.isPending
                  ? t("common.saving")
                  : listing.status === "Draft"
                    ? t("edl.saveDraft")
                    : t("edl.saveReview")}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-t-muted">{hint}</p>}
    </div>
  );
}

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  const { t } = useLanguage();
  return (
    <Field label={label}>
      {(id) => (
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={wsInput}
        >
          <option value="">{t("post.notSpecified")}</option>
          {/* Keep a stored value the list no longer offers. */}
          {value && !options.some(([option]) => option === value) && (
            <option value={value}>{value}</option>
          )}
          {options.map(([option, name]) => (
            <option key={option} value={option}>
              {name}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
