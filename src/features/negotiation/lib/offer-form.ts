import type { MessageKey } from "@/shared/i18n/use-language";

import type { Offer, OfferInput } from "../api/offers.api";
import type { DeliveryTerms, Quotation } from "../api/quotations.api";
import { addisToday, cleanNumber, MESSAGE_MAX } from "./quotation-form";

export type OfferValues = {
  pricePerUnit: string;
  quantity: string;
  /** Only asked for when neither the listing nor the quotation fixes a unit. */
  unit: string;
  deliveryTerms: DeliveryTerms | "";
  deliveryTermsOther: string;
  deliveryLocation: string;
  deliveryDate: string;
  validUntil: string;
  message: string;
};

export type OfferErrors = Partial<Record<keyof OfferValues, MessageKey>>;

const PRICE = /^\d{1,14}(\.\d{1,4})?$/;
const QUANTITY = /^\d{1,15}(\.\d{1,3})?$/;

/** Terms an offer can start from: the offer being answered, or the quotation. */
type BaseTerms = Pick<
  Offer | Quotation,
  | "price_per_unit"
  | "quantity"
  | "unit"
  | "delivery_terms"
  | "delivery_terms_other"
  | "delivery_location"
  | "delivery_date"
>;

/**
 * Starting values. A counter starts from the terms it answers, a new offer
 * from the latest terms in the conversation, else from the listing itself.
 */
export function initialOfferValues(
  base: BaseTerms | undefined,
  listing: { price_amount: string | null; quantity: string | null },
  defaults: { valid_until: string; remaining_quantity: string | null },
  unit: string | null,
): OfferValues {
  const today = addisToday();
  if (base) {
    return {
      pricePerUnit: base.price_per_unit,
      quantity: base.quantity,
      unit: base.unit,
      deliveryTerms: base.delivery_terms,
      deliveryTermsOther: base.delivery_terms_other ?? "",
      deliveryLocation: base.delivery_location,
      // A date that has passed has to be chosen again.
      deliveryDate: base.delivery_date >= today ? base.delivery_date : "",
      validUntil: defaults.valid_until,
      message: "",
    };
  }
  return {
    pricePerUnit: listing.price_amount ?? "",
    quantity: defaults.remaining_quantity ?? "",
    unit: unit ?? "",
    deliveryTerms: "",
    deliveryTermsOther: "",
    deliveryLocation: "",
    deliveryDate: "",
    validUntil: defaults.valid_until,
    message: "",
  };
}

export function validateOffer(
  values: OfferValues,
  options: { remaining: string | null; maxValidUntil: string },
): OfferErrors {
  const errors: OfferErrors = {};
  const price = cleanNumber(values.pricePerUnit);
  const quantity = cleanNumber(values.quantity);
  if (!PRICE.test(price) || Number(price) <= 0) errors.pricePerUnit = "quote.v.price";
  if (!QUANTITY.test(quantity) || Number(quantity) <= 0) errors.quantity = "quote.v.quantity";
  else if (options.remaining && Number(quantity) > Number(options.remaining))
    errors.quantity = "quote.v.quantityTooMuch";
  if (!values.unit.trim()) errors.unit = "quote.v.unit";
  if (!values.deliveryTerms) errors.deliveryTerms = "quote.v.deliveryTerms";
  if (values.deliveryTerms === "other" && !values.deliveryTermsOther.trim())
    errors.deliveryTermsOther = "quote.v.deliveryTermsOther";
  if (values.deliveryLocation.trim().length < 2)
    errors.deliveryLocation = "quote.v.deliveryLocation";
  const today = addisToday();
  if (!values.deliveryDate) errors.deliveryDate = "quote.v.deliveryDate";
  else if (values.deliveryDate < today) errors.deliveryDate = "quote.v.datePast";
  if (!values.validUntil) errors.validUntil = "quote.v.validUntil";
  else if (values.validUntil < today) errors.validUntil = "quote.v.datePast";
  else if (values.validUntil > options.maxValidUntil) errors.validUntil = "quote.v.validTooLong";
  if (values.message.length > MESSAGE_MAX) errors.message = "quote.v.messageTooLong";
  return errors;
}

export function toOfferInput(values: OfferValues, currency: string): OfferInput {
  const text = (value: string) => value.trim() || null;
  return {
    price_per_unit: cleanNumber(values.pricePerUnit),
    quantity: cleanNumber(values.quantity),
    currency,
    unit: values.unit.trim(),
    delivery_terms: values.deliveryTerms as DeliveryTerms,
    delivery_terms_other: values.deliveryTerms === "other" ? text(values.deliveryTermsOther) : null,
    delivery_location: values.deliveryLocation.trim(),
    delivery_date: values.deliveryDate,
    valid_until: values.validUntil,
    message: text(values.message),
  };
}

/** The offer's terms in the shape the shared summary list shows. */
export function offerSummaryTerms(offer: Offer) {
  return {
    ...offer,
    grade: null,
    process: null,
    origin: null,
    harvest_year: null,
    delivery_notes: null,
  };
}
