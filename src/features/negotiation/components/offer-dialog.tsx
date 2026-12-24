import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

import {
  fieldClass,
  FormField,
  FormSection,
} from "@/features/marketplace/components/posting-form/form-field";
import { unitLabel } from "@/features/marketplace/lib/commodity-labels";
import { QUANTITY_UNITS } from "@/features/marketplace/schemas/listing.schema";
import type { ConversationDetail } from "@/features/negotiation/api/conversations.api";
import { counterOffer, makeOffer, type Offer } from "@/features/negotiation/api/offers.api";
import { DELIVERY_TERMS } from "@/features/negotiation/api/quotations.api";
import { refreshConversations } from "@/features/negotiation/hooks/use-conversations";
import {
  initialOfferValues,
  toOfferInput,
  validateOffer,
  type OfferErrors,
  type OfferValues,
} from "@/features/negotiation/lib/offer-form";
import { addisToday, MESSAGE_MAX, quotationTotal } from "@/features/negotiation/lib/quotation-form";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import { FieldError, Footer, Prefixed } from "./quotation-dialog";
import { formatAmount, QuotationSummary } from "./quotation-summary";

/**
 * Makes an offer in a conversation, or counters the open one (`answering`):
 * the terms, then a review of exactly what the other side will see.
 */
export function OfferDialog({
  conversation,
  answering,
  open,
  onOpenChange,
}: {
  conversation: ConversationDetail;
  /** The open offer being countered; absent for a new offer. */
  answering?: Offer | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const { listing, offer_availability: availability } = conversation;
  const quotation = conversation.quotations[0];
  // Units and currency follow the quotation on a buy request, else the listing.
  const currency = quotation?.currency ?? listing.currency;
  const fixedUnit = quotation?.unit ?? listing.quantity_unit;
  const base = answering ?? conversation.offers[0] ?? quotation;
  const [step, setStep] = useState<"form" | "review">("form");
  const [values, setValues] = useState<OfferValues>(() =>
    initialOfferValues(base, listing, availability.defaults, fixedUnit),
  );
  const [errors, setErrors] = useState<OfferErrors>({});

  const send = useMutation({
    mutationFn: () => {
      const input = toOfferInput(values, currency);
      return answering ? counterOffer(answering.id, input) : makeOffer(conversation.id, input);
    },
    onSuccess: () => {
      void refreshConversations(queryClient);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.me.conversationMessages(conversation.id),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.quotations });
      onOpenChange(false);
    },
    onError: () => {
      // The other side may have acted meanwhile: refresh what the thread shows.
      void refreshConversations(queryClient);
    },
  });

  const set =
    <K extends keyof OfferValues>(key: K) =>
    (value: OfferValues[K]) => {
      setValues((previous) => ({ ...previous, [key]: value }));
      if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
    };

  const review = () => {
    const found = validateOffer(values, {
      remaining: availability.defaults.remaining_quantity,
      maxValidUntil: availability.defaults.max_valid_until,
    });
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    send.reset();
    setStep("review");
  };

  const unit = values.unit || fixedUnit || "";
  const total = quotationTotal(values.pricePerUnit, values.quantity);
  const counterpart = conversation.counterpart?.name ?? t("desk.trader");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-xl flex-col gap-0 overflow-hidden rounded-2xl border-t-border bg-t-surface p-0 text-t-ink">
        <DialogHeader className="border-b border-t-border px-5 py-4 text-left sm:px-6">
          <DialogTitle>{answering ? t("offer.title.counter") : t("offer.title.make")}</DialogTitle>
          <DialogDescription className="text-t-muted">
            {step === "review"
              ? t("offer.reviewText", { name: counterpart })
              : answering
                ? t("offer.introCounter", { name: counterpart })
                : t("offer.intro", { name: counterpart })}
          </DialogDescription>
        </DialogHeader>

        {step === "review" ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <QuotationSummary
                terms={{
                  ...toOfferInput(values, currency),
                  unit,
                  total_amount: total,
                  grade: null,
                  process: null,
                  origin: null,
                  harvest_year: null,
                  delivery_notes: null,
                }}
              />
              <p className="mt-4 text-xs leading-5 text-t-muted">{t("offer.reviewNote")}</p>
              {send.error && (
                <p
                  className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                  role="alert"
                >
                  {tx(send.error.message)}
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
                  : answering
                    ? t("offer.sendCounter")
                    : t("offer.send")}
              </button>
            </Footer>
          </>
        ) : (
          <>
            <form
              id="offer-form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                review();
              }}
              className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6"
            >
              {answering && (
                <div className="rounded-xl border border-t-border bg-t-bg/60 px-4 py-3 text-sm">
                  <p className="text-xs text-t-muted">{t("offer.answering")}</p>
                  <p className="mt-0.5 font-medium tabular-nums text-t-ink">
                    {formatAmount(answering.price_per_unit, answering.currency)} /{" "}
                    {unitLabel(answering.unit)} ·{" "}
                    {formatAmount(answering.total_amount, answering.currency)}
                  </p>
                </div>
              )}
              <FormSection level={3} title={t("quote.section.pricing")}>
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

              <FormSection level={3} title={t("quote.section.delivery")}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label={t("quote.deliveryTerms")} required>
                    <select
                      value={values.deliveryTerms}
                      aria-invalid={Boolean(errors.deliveryTerms)}
                      onChange={(event) =>
                        set("deliveryTerms")(event.target.value as OfferValues["deliveryTerms"])
                      }
                      className={fieldClass}
                    >
                      <option value="">{t("quote.choose")}</option>
                      {DELIVERY_TERMS.filter((terms) =>
                        availability.defaults.delivery_terms.includes(terms),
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
                  <FormField label={t("quote.validUntil")} required help={t("offer.validHelp")}>
                    <input
                      type="date"
                      min={addisToday()}
                      max={availability.defaults.max_valid_until}
                      value={values.validUntil}
                      aria-invalid={Boolean(errors.validUntil)}
                      onChange={(event) => set("validUntil")(event.target.value)}
                      className={fieldClass}
                    />
                    <FieldError error={errors.validUntil} />
                  </FormField>
                </div>
              </FormSection>

              <FormField
                label={t("offer.note")}
                hint={t("quote.chars", { n: values.message.length, max: MESSAGE_MAX })}
              >
                <textarea
                  rows={3}
                  maxLength={MESSAGE_MAX}
                  value={values.message}
                  aria-invalid={Boolean(errors.message)}
                  onChange={(event) => set("message")(event.target.value)}
                  placeholder={t("offer.notePlaceholder")}
                  className={cn(fieldClass, "resize-none")}
                />
                <FieldError error={errors.message} />
              </FormField>
            </form>
            <Footer>
              {Object.values(errors).some(Boolean) && (
                <p className="mr-auto self-center text-xs font-semibold text-red-600" role="alert">
                  {tx("quote.v.fixFields")}
                </p>
              )}
              <button
                type="submit"
                form="offer-form"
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
