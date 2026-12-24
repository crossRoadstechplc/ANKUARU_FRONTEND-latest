import type { MessageKey } from "@/shared/i18n/use-language";
import type { MarketPost } from "@/features/marketplace/types/commodity";

import type {
  DeliveryTerms,
  ListingQuotations,
  Quotation,
  QuotationInput,
} from "../api/quotations.api";

/** The quotation form's values; every field is text until it is sent. */
export type QuotationValues = {
  pricePerUnit: string;
  quantity: string;
  /** Only asked for when the buy request has no unit of its own. */
  unit: string;
  grade: string;
  process: string;
  origin: string;
  harvestYear: string;
  deliveryTerms: DeliveryTerms | "";
  deliveryTermsOther: string;
  deliveryLocation: string;
  deliveryDate: string;
  validUntil: string;
  deliveryNotes: string;
  message: string;
};

export type QuotationErrors = Partial<Record<keyof QuotationValues, MessageKey>>;

const PRICE = /^\d{1,14}(\.\d{1,4})?$/;
const QUANTITY = /^\d{1,15}(\.\d{1,3})?$/;
export const MESSAGE_MAX = 1000;

/** "1,250.50" → "1250.50"; spaces and thousands separators are dropped. */
export function cleanNumber(value: string) {
  return value.replace(/[\s,]/g, "");
}

/** The starting values: an existing quotation's terms, or the request's own details. */
export function initialValues(
  post: MarketPost,
  state: ListingQuotations,
  current?: Quotation,
): QuotationValues {
  if (current) {
    return {
      pricePerUnit: current.price_per_unit,
      quantity: current.quantity,
      unit: current.unit,
      grade: current.grade ?? "",
      process: current.process ?? "",
      origin: current.origin ?? "",
      harvestYear: current.harvest_year ? String(current.harvest_year) : "",
      deliveryTerms: current.delivery_terms,
      deliveryTermsOther: current.delivery_terms_other ?? "",
      deliveryLocation: current.delivery_location,
      deliveryDate: current.delivery_date,
      validUntil: addisDate(current.valid_until),
      deliveryNotes: current.delivery_notes ?? "",
      message: current.message ?? "",
    };
  }
  return {
    pricePerUnit: "",
    // The whole remaining quantity is the usual answer; the seller can lower it.
    quantity: state.listing.remaining_quantity ?? state.listing.quantity_amount ?? "",
    unit: state.listing.quantity_unit ?? "",
    grade: post.grade ?? "",
    process: post.process ?? "",
    origin: "",
    harvestYear: "",
    deliveryTerms: "",
    deliveryTermsOther: "",
    deliveryLocation: "",
    deliveryDate: "",
    validUntil: state.defaults.valid_until,
    deliveryNotes: "",
    message: "",
  };
}

/** The Addis Ababa calendar day of a timestamp, e.g. the day a quotation is valid until. */
export function addisDate(timestamp: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

/** Today in Addis Ababa, the day the API checks dates against. */
export function addisToday() {
  return addisDate(new Date().toISOString());
}

/** The same rules as the API, so the form catches what it would refuse. */
export function validateQuotation(
  values: QuotationValues,
  options: { coffee: boolean; remaining: string | null; maxValidUntil: string },
): QuotationErrors {
  const errors: QuotationErrors = {};
  const price = cleanNumber(values.pricePerUnit);
  const quantity = cleanNumber(values.quantity);
  if (!PRICE.test(price) || Number(price) <= 0) errors.pricePerUnit = "quote.v.price";
  if (!QUANTITY.test(quantity) || Number(quantity) <= 0) errors.quantity = "quote.v.quantity";
  else if (options.remaining && compareDecimal(quantity, options.remaining) > 0)
    errors.quantity = "quote.v.quantityTooMuch";
  if (!values.unit.trim()) errors.unit = "quote.v.unit";
  if (options.coffee && !values.grade) errors.grade = "quote.v.grade";
  if (options.coffee && !values.process) errors.process = "quote.v.process";
  if (values.harvestYear && !/^(19|20|21)\d{2}$/.test(values.harvestYear))
    errors.harvestYear = "quote.v.harvestYear";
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

/** The request body for valid values. */
export function toQuotationInput(
  values: QuotationValues,
  currency: string,
  expectedVersion?: number,
): QuotationInput {
  const text = (value: string) => value.trim() || null;
  return {
    price_per_unit: cleanNumber(values.pricePerUnit),
    quantity: cleanNumber(values.quantity),
    currency,
    unit: values.unit.trim(),
    grade: text(values.grade),
    process: text(values.process),
    origin: text(values.origin),
    harvest_year: values.harvestYear ? Number(values.harvestYear) : null,
    delivery_terms: values.deliveryTerms as DeliveryTerms,
    delivery_terms_other: values.deliveryTerms === "other" ? text(values.deliveryTermsOther) : null,
    delivery_location: values.deliveryLocation.trim(),
    delivery_date: values.deliveryDate,
    valid_until: values.validUntil,
    delivery_notes: text(values.deliveryNotes),
    message: text(values.message),
    ...(expectedVersion ? { expected_version: expectedVersion } : {}),
  };
}

function scaled(value: string, scale: number) {
  const [whole = "0", fraction = ""] = value.split(".");
  return BigInt(whole + fraction.padEnd(scale, "0").slice(0, scale));
}

function compareDecimal(a: string, b: string) {
  const difference = scaled(a, 3) - scaled(b, 3);
  return difference === 0n ? 0 : difference < 0n ? -1 : 1;
}

/**
 * price × quantity to the cent, exactly as the API computes it (half away
 * from zero), or null while either is not a valid number.
 */
export function quotationTotal(pricePerUnit: string, quantity: string): string | null {
  const price = cleanNumber(pricePerUnit);
  const amount = cleanNumber(quantity);
  if (!PRICE.test(price) || !QUANTITY.test(amount)) return null;
  // 4 + 3 decimals in the product; keep 2, rounding the 5 dropped half up.
  const rounded = (scaled(price, 4) * scaled(amount, 3) + 50_000n) / 100_000n;
  const digits = rounded.toString().padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
