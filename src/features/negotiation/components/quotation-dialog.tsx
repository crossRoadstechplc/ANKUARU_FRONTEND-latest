import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  localName,
} from "@/features/marketplace/data/commodity-taxonomy";
import {
  fieldClass,
  FormField,
  FormSection,
} from "@/features/marketplace/components/posting-form/form-field";
import { gradeDisplay, unitLabel } from "@/features/marketplace/lib/commodity-labels";
import { QUANTITY_UNITS } from "@/features/marketplace/schemas/listing.schema";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { ApiRequestError } from "@/shared/api/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { token, track } from "@/shared/lib/analytics";
import { cn } from "@/shared/lib/utils";

import {
  DELIVERY_TERMS,
  submitQuotation,
  type ListingQuotations,
  type Quotation,
} from "../api/quotations.api";
import {
  addisToday,
  initialValues,
  MESSAGE_MAX,
  quotationTotal,
  toQuotationInput,
  validateQuotation,
  type QuotationErrors,
  type QuotationValues,
} from "../lib/quotation-form";
import { formatAmount, formatQuantityText, QuotationSummary } from "./quotation-summary";

type Step = "form" | "review" | "done";

/**
 * Submits a quotation on a buy request, or edits the seller's current one:
 * the terms, then a review of exactly what the buyer will see.
 */
export function QuotationDialog({
  post,
  state,
  current,
  open,
  onOpenChange,
}: {
  post: MarketPost;
  state: ListingQuotations;
  /** The quotation being edited; absent for a new one. */
  current?: Quotation | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("form");
  const [values, setValues] = useState<QuotationValues>(() => initialValues(post, state, current));
  const [errors, setErrors] = useState<QuotationErrors>({});
  const coffee = post.categoryId === "coffee";
  const currency = state.listing.currency;
  const fixedUnit = state.listing.quantity_unit;
  const editing = Boolean(current);

  const send = useMutation({
    mutationFn: () =>
      submitQuotation(post.id, toQuotationInput(values, currency, current?.version)),
    onSuccess: () => {
      if (!editing) {
        track("generate_lead", {
          listing_intent: post.intent,
          item_category: token(post.categoryId),
        });
      }
      setStep("done");
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.quotations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
    },
    onError: (error) => {
      // Someone else changed it meanwhile: show the current state behind the dialog.
      if (error instanceof ApiRequestError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.listingQuotations(post.id) });
      }
    },
  });

  const set =
    <K extends keyof QuotationValues>(key: K) =>
    (value: QuotationValues[K]) => {
      setValues((previous) => ({ ...previous, [key]: value }));
      if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
    };

  const review = () => {
    const found = validateQuotation(values, {
      coffee,
      remaining: state.listing.remaining_quantity,
      maxValidUntil: state.defaults.max_valid_until,
    });
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    send.reset();
    setStep("review");
  };

  const unit = values.unit || fixedUnit || "";
  const total = quotationTotal(values.pricePerUnit, values.quantity);
  const title =
    step === "done"
      ? t(editing ? "quote.updatedTitle" : "quote.doneTitle")
      : t(editing ? "quote.title.edit" : "quote.title.submit");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-2xl flex-col gap-0 overflow-hidden rounded-2xl border-t-border bg-t-surface p-0 text-t-ink">
        <DialogHeader className="border-b border-t-border px-5 py-4 text-left sm:px-6">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-t-muted">
            {step === "done"
              ? t(editing ? "quote.updatedText" : "quote.doneText")
              : step === "review"
                ? t("quote.reviewText")
                : t("quote.intro", { product: post.productName })}
          </DialogDescription>
        </DialogHeader>

        {step === "done" && (
          <div className="space-y-5 px-5 py-6 sm:px-6">
            <p className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden />
              {t("quote.doneNext")}
            </p>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="ank-btn h-11 w-full rounded-xl bg-t-primary text-sm font-semibold text-white"
            >
              {t("common.done")}
            </button>
          </div>
        )}

        {step === "review" && (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <QuotationSummary
                terms={{
                  ...toQuotationInput(values, currency),
                  currency,
                  unit,
                  total_amount: total,
                  grade: values.grade || null,
                  process: values.process || null,
                  origin: values.origin.trim() || null,
                  harvest_year: values.harvestYear ? Number(values.harvestYear) : null,
                  delivery_terms_other: values.deliveryTermsOther.trim() || null,
                  valid_until: values.validUntil,
                  delivery_notes: values.deliveryNotes.trim() || null,
                  message: values.message.trim() || null,
                }}
              />
              <p className="mt-4 text-xs leading-5 text-t-muted">{t("quote.reviewNote")}</p>
              {send.error && (
                <p
                  className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                  role="alert"
                >
                  {send.error.message}
                </p>
              )}
            </div>
            <Footer>
              <button
                type="button"
                onClick={() => setStep("form")}
                className="ank-btn inline-flex h-11 items-center gap-2 rounded-xl border border-t-border px-4 text-sm font-semibold text-t-ink"
              >
                <ArrowLeft className="size-4" aria-hidden />
                {t("quote.back")}
              </button>
              <button
                type="button"
                disabled={send.isPending}
                onClick={() => send.mutate()}
                className="ank-btn h-11 flex-1 rounded-xl bg-t-cta px-4 text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60 sm:flex-none"
              >
                {send.isPending
                  ? t("common.sending")
                  : t(editing ? "quote.saveChanges" : "quote.submit")}
              </button>
            </Footer>
          </>
        )}

        {step === "form" && (
          <>
            <form
              id="quotation-form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                review();
              }}
              className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6"
            >
              <FormSection
                level={3}
                title={t("quote.section.pricing")}
                description={requestSummary(state, t)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={t("quote.pricePerUnit", {
                      unit: unit ? unitLabel(unit) : t("quote.unitWord"),
                    })}
                    required
                  >
                    <Prefixed prefix={currency}>
                      <input
                        inputMode="decimal"
                        value={values.pricePerUnit}
                        onChange={(event) => set("pricePerUnit")(event.target.value)}
                        aria-invalid={Boolean(errors.pricePerUnit)}
                        placeholder="0.00"
                        className={cn(fieldClass, "pl-14 tabular-nums")}
                      />
                    </Prefixed>
                    <FieldError error={errors.pricePerUnit} />
                  </FormField>
                  <FormField label={t("quote.quantity")} required>
                    <div className="flex gap-2">
                      <input
                        inputMode="decimal"
                        value={values.quantity}
                        onChange={(event) => set("quantity")(event.target.value)}
                        aria-invalid={Boolean(errors.quantity)}
                        className={cn(fieldClass, "min-w-0 flex-1 tabular-nums")}
                      />
                      {fixedUnit ? (
                        <span className="flex min-h-11 items-center rounded-lg bg-t-bg px-3 text-sm text-t-muted">
                          {unitLabel(fixedUnit)}
                        </span>
                      ) : (
                        <select
                          value={values.unit}
                          aria-label={t("quote.unit")}
                          aria-invalid={Boolean(errors.unit)}
                          onChange={(event) => set("unit")(event.target.value)}
                          className={cn(fieldClass, "w-28")}
                        >
                          <option value="">{t("quote.unit")}</option>
                          {QUANTITY_UNITS.map((option) => (
                            <option key={option} value={option}>
                              {unitLabel(option)}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <FieldError error={errors.quantity ?? errors.unit} />
                  </FormField>
                </div>
                <p className="flex items-baseline justify-between rounded-xl bg-t-bg px-4 py-3 text-sm">
                  <span className="text-t-muted">{t("quote.total")}</span>
                  <span className="font-semibold tabular-nums text-t-ink">
                    {total ? formatAmount(total, currency) : "—"}
                  </span>
                </p>
              </FormSection>

              <FormSection level={3} title={t("quote.section.specs")}>
                <div className="grid gap-4 sm:grid-cols-2">
                  {coffee && (
                    <>
                      <FormField
                        label={t("quote.grade")}
                        required
                        help={differs(values.grade, post.grade, t)}
                      >
                        <select
                          value={values.grade}
                          aria-invalid={Boolean(errors.grade)}
                          onChange={(event) => set("grade")(event.target.value)}
                          className={fieldClass}
                        >
                          <option value="">{t("quote.choose")}</option>
                          {COFFEE_GRADES.map((grade) => (
                            <option key={grade} value={grade}>
                              {gradeDisplay(grade)}
                            </option>
                          ))}
                        </select>
                        <FieldError error={errors.grade} />
                      </FormField>
                      <FormField
                        label={t("quote.process")}
                        required
                        help={differs(values.process, post.process, t)}
                      >
                        <select
                          value={values.process}
                          aria-invalid={Boolean(errors.process)}
                          onChange={(event) => set("process")(event.target.value)}
                          className={fieldClass}
                        >
                          <option value="">{t("quote.choose")}</option>
                          {COFFEE_PROCESSES.map((process) => (
                            <option key={process.id} value={process.id}>
                              {localName(process)}
                            </option>
                          ))}
                        </select>
                        <FieldError error={errors.process} />
                      </FormField>
                    </>
                  )}
                  <FormField label={t("quote.origin")} hint={t("post.optional")}>
                    <input
                      value={values.origin}
                      maxLength={80}
                      onChange={(event) => set("origin")(event.target.value)}
                      placeholder={t("quote.originPlaceholder")}
                      className={fieldClass}
                    />
                  </FormField>
                  <FormField label={t("quote.harvestYear")} hint={t("post.optional")}>
                    <input
                      inputMode="numeric"
                      maxLength={4}
                      value={values.harvestYear}
                      aria-invalid={Boolean(errors.harvestYear)}
                      onChange={(event) =>
                        set("harvestYear")(event.target.value.replace(/\D/g, ""))
                      }
                      placeholder={addisToday().slice(0, 4)}
                      className={fieldClass}
                    />
                    <FieldError error={errors.harvestYear} />
                  </FormField>
                </div>
              </FormSection>

              <FormSection level={3} title={t("quote.section.delivery")}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={t("quote.deliveryTerms")} required>
                    <select
                      value={values.deliveryTerms}
                      aria-invalid={Boolean(errors.deliveryTerms)}
                      onChange={(event) =>
                        set("deliveryTerms")(event.target.value as QuotationValues["deliveryTerms"])
                      }
                      className={fieldClass}
                    >
                      <option value="">{t("quote.choose")}</option>
                      {DELIVERY_TERMS.filter((terms) =>
                        state.defaults.delivery_terms.includes(terms),
                      ).map((terms) => (
                        <option key={terms} value={terms}>
                          {t(`quote.terms.${terms}` as MessageKey)}
                        </option>
                      ))}
                    </select>
                    <FieldError error={errors.deliveryTerms} />
                  </FormField>
                  {values.deliveryTerms === "other" && (
                    <FormField label={t("quote.deliveryTermsOther")} required>
                      <input
                        value={values.deliveryTermsOther}
                        maxLength={120}
                        aria-invalid={Boolean(errors.deliveryTermsOther)}
                        onChange={(event) => set("deliveryTermsOther")(event.target.value)}
                        className={fieldClass}
                      />
                      <FieldError error={errors.deliveryTermsOther} />
                    </FormField>
                  )}
                  <FormField label={t("quote.deliveryLocation")} required>
                    <input
                      value={values.deliveryLocation}
                      maxLength={160}
                      aria-invalid={Boolean(errors.deliveryLocation)}
                      onChange={(event) => set("deliveryLocation")(event.target.value)}
                      placeholder={t("quote.deliveryLocationPlaceholder")}
                      className={fieldClass}
                    />
                    <FieldError error={errors.deliveryLocation} />
                  </FormField>
                  <FormField label={t("quote.deliveryDate")} required>
                    <input
                      type="date"
                      min={addisToday()}
                      value={values.deliveryDate}
                      aria-invalid={Boolean(errors.deliveryDate)}
                      onChange={(event) => set("deliveryDate")(event.target.value)}
                      className={fieldClass}
                    />
                    <FieldError error={errors.deliveryDate} />
                  </FormField>
                  <FormField
                    label={t("quote.deliveryNotes")}
                    hint={t("post.optional")}
                    className="sm:col-span-2"
                  >
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={values.deliveryNotes}
                      onChange={(event) => set("deliveryNotes")(event.target.value)}
                      className={cn(fieldClass, "resize-none")}
                    />
                  </FormField>
                </div>
              </FormSection>

              <FormSection level={3} title={t("quote.section.validity")}>
                <FormField label={t("quote.validUntil")} required help={t("quote.validHelp")}>
                  <input
                    type="date"
                    min={addisToday()}
                    max={state.defaults.max_valid_until}
                    value={values.validUntil}
                    aria-invalid={Boolean(errors.validUntil)}
                    onChange={(event) => set("validUntil")(event.target.value)}
                    className={cn(fieldClass, "sm:max-w-xs")}
                  />
                  <FieldError error={errors.validUntil} />
                </FormField>
                <FormField
                  label={t("quote.message")}
                  hint={t("quote.chars", { n: values.message.length, max: MESSAGE_MAX })}
                  help={t("quote.messageHelp")}
                >
                  <textarea
                    rows={4}
                    maxLength={MESSAGE_MAX}
                    value={values.message}
                    aria-invalid={Boolean(errors.message)}
                    onChange={(event) => set("message")(event.target.value)}
                    placeholder={t("quote.messagePlaceholder")}
                    className={cn(fieldClass, "resize-none")}
                  />
                  <FieldError error={errors.message} />
                </FormField>
              </FormSection>
            </form>
            <Footer>
              {state.usage && !editing && (
                <p className="mr-auto self-center text-xs text-t-muted">
                  {t("quote.usage", { remaining: state.usage.remaining, limit: state.usage.limit })}
                </p>
              )}
              {Object.values(errors).some(Boolean) && (
                <p className="mr-auto self-center text-xs font-semibold text-red-600" role="alert">
                  {tx("quote.v.fixFields")}
                </p>
              )}
              <button
                type="submit"
                form="quotation-form"
                className="ank-btn h-11 flex-1 rounded-xl bg-t-primary px-5 text-sm font-bold text-white sm:flex-none"
              >
                {t("quote.review")}
              </button>
            </Footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-end gap-3 border-t border-t-border bg-t-surface px-5 py-4 sm:px-6">
      {children}
    </div>
  );
}

export function Prefixed({ prefix, children }: { prefix: string; children: ReactNode }) {
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-t-muted">
        {prefix}
      </span>
      {children}
    </span>
  );
}

export function FieldError({ error }: { error: MessageKey | undefined }) {
  const { t } = useLanguage();
  if (!error) return null;
  // Announced as it appears; the field beside it is marked aria-invalid.
  return (
    <span role="alert" className="mt-1.5 block text-xs font-semibold text-red-600">
      {t(error)}
    </span>
  );
}

type Translate = ReturnType<typeof useLanguage>["t"];

/** What the buyer asked for, and what is still open. */
function requestSummary(state: ListingQuotations, t: Translate) {
  const {
    quantity_amount: amount,
    quantity_unit: unit,
    remaining_quantity: remaining,
  } = state.listing;
  if (!amount || !unit) return t("quote.requestOpenQuantity");
  const requested = formatQuantityText(amount, unit);
  return remaining && remaining !== amount
    ? t("quote.requestRemaining", { requested, remaining: formatQuantityText(remaining, unit) })
    : t("quote.requestQuantity", { requested });
}

/** "Differs from the request" under a specification the seller changed. */
function differs(value: string, requested: string | undefined, t: Translate) {
  return requested && value && value !== requested ? t("quote.differs") : undefined;
}
