import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Check, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { fetchAdminUsers, type AdminListing, type AdminUser } from "@/features/admin/api/admin.api";
import { Field, inputClass } from "@/features/admin/components/demo-ui";
import { FormDialogActions } from "@/features/admin/components/page/form-dialog";
import { useAdminListingActions } from "@/features/admin/hooks/use-admin-listings";
import { usePublicCatalog } from "@/features/admin/hooks/use-catalog";
import { TRADER_ROLE_LABELS } from "@/features/admin/lib/roles";
import { REGIONS } from "@/features/admin/lib/places";
import { FormAlert } from "@/features/auth/components/form-alert";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";

type Values = {
  categoryId: string;
  productKey: string;
  quantity: string;
  price: string;
  currency: "ETB" | "USD";
  region: string;
  description: string;
  status: "Active" | "Pending Review";
};

const EMPTY: Values = {
  categoryId: "",
  productKey: "",
  quantity: "",
  price: "",
  currency: "ETB",
  region: "",
  description: "",
  status: "Pending Review",
};

/** Whether this account may post this kind of listing (buyers buy, sellers sell). */
const allows = (user: AdminUser, intent: "sell" | "buy") =>
  user.role === "both" || (intent === "sell" ? user.role === "seller" : user.role === "buyer");

/**
 * Posts a sell offer or buy inquiry for a real trader account, e.g. one sent by
 * phone or at a market. It goes through the same checks as the trader's own post.
 */
export function OfferForm({
  intent,
  onPosted,
  onCancel,
}: {
  intent: "sell" | "buy";
  onPosted: (listing: AdminListing) => void;
  onCancel: () => void;
}) {
  const { categories } = usePublicCatalog();
  const { create } = useAdminListingActions();
  const [values, setValues] = useState<Values>(EMPTY);
  const [trader, setTrader] = useState<AdminUser | null>(null);
  const [errors, setErrors] = useState<
    Partial<Record<keyof Values | "trader", string | undefined>>
  >({});

  const category = categories.find((item) => item.id === values.categoryId);
  const products = (category?.products ?? []).filter((product) => product.active);
  const product = products.find((item) => item.key === values.productKey);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems: typeof errors = {};
    if (!trader) problems.trader = `Choose the ${intent === "sell" ? "seller" : "buyer"}.`;
    else if (!allows(trader, intent))
      problems.trader = `This account trades as ${TRADER_ROLE_LABELS[trader.role].toLowerCase()} and cannot post ${intent === "sell" ? "offers" : "inquiries"}.`;
    if (!values.categoryId) problems.categoryId = "Choose a commodity.";
    if (!product) problems.productKey = "Choose a product.";
    const price = values.price.trim() === "" ? null : Number(values.price);
    if (price !== null && !(price >= 0))
      problems.price = "Enter a price of 0 or more, or leave it empty.";
    if (values.status === "Active" && trader && !trader.verified)
      problems.status = "Only a verified trader's listing can go live straight away.";
    setErrors(problems);
    if (Object.keys(problems).length || !trader || !product) return;

    create.mutate(
      {
        owner_id: trader.id,
        status: values.status,
        intent,
        category: values.categoryId,
        product: product.key,
        quantity: values.quantity.trim() ? `${values.quantity.trim()} ${product.unit}` : null,
        price_amount: price,
        price_currency: values.currency,
        region: values.region || null,
        description: values.description.trim() || null,
      },
      { onSuccess: onPosted },
    );
  };

  return (
    <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      {create.error && (
        <div className="md:col-span-2">
          <FormAlert message={create.error.message} />
        </div>
      )}
      <TraderPicker
        intent={intent}
        value={trader}
        onChange={(next) => {
          setTrader(next);
          setErrors((current) => ({ ...current, trader: undefined, status: undefined }));
        }}
        error={errors.trader}
      />
      <Field label="Commodity" error={errors.categoryId}>
        {(id, hint) => (
          <select
            id={id}
            aria-describedby={hint}
            value={values.categoryId}
            onChange={(event) => {
              set("categoryId", event.target.value);
              set("productKey", "");
            }}
            className={inputClass}
          >
            <option value="">Choose a commodity</option>
            {categories
              .filter((item) => item.active)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <Field
        label="Product"
        error={errors.productKey}
        hint={
          values.categoryId && products.length === 0
            ? "No active products: add one under Catalog → Products."
            : undefined
        }
      >
        {(id, hint) => (
          <select
            id={id}
            aria-describedby={hint}
            value={values.productKey}
            disabled={!values.categoryId}
            onChange={(event) => set("productKey", event.target.value)}
            className={inputClass}
          >
            <option value="">
              {values.categoryId ? "Choose a product" : "Choose a commodity first"}
            </option>
            {products.map((item) => (
              <option key={item.id} value={item.key}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label={`Quantity${product ? ` (${product.unit})` : ""}`} hint="Optional">
        {(id, hint) => (
          <input
            id={id}
            aria-describedby={hint}
            inputMode="decimal"
            value={values.quantity}
            onChange={(event) => set("quantity", event.target.value)}
            className={inputClass}
          />
        )}
      </Field>
      <div className="grid grid-cols-[1fr_6rem] gap-2">
        <Field
          label={intent === "sell" ? "Asking price" : "Target price"}
          error={errors.price}
          hint="Leave empty for price on request"
        >
          {(id, hint) => (
            <input
              id={id}
              aria-describedby={hint}
              inputMode="decimal"
              value={values.price}
              onChange={(event) => set("price", event.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Currency">
          {(id) => (
            <select
              id={id}
              value={values.currency}
              onChange={(event) => set("currency", event.target.value as Values["currency"])}
              className={inputClass}
            >
              <option>ETB</option>
              <option>USD</option>
            </select>
          )}
        </Field>
      </div>
      <Field label="Region" hint="Optional">
        {(id, hint) => (
          <select
            id={id}
            aria-describedby={hint}
            value={values.region}
            onChange={(event) => set("region", event.target.value)}
            className={inputClass}
          >
            <option value="">Not given</option>
            {REGIONS.map((region) => (
              <option key={region}>{region}</option>
            ))}
          </select>
        )}
      </Field>
      <Field
        label="Status"
        error={errors.status}
        hint={
          errors.status
            ? undefined
            : trader && !trader.verified
              ? "This trader is not verified yet, so the listing is saved as a draft."
              : "Active posts appear on the market straight away."
        }
      >
        {(id, hint) => (
          <select
            id={id}
            aria-describedby={hint}
            value={values.status}
            onChange={(event) => set("status", event.target.value as Values["status"])}
            className={inputClass}
          >
            <option value="Pending Review">Pending Review</option>
            <option value="Active">Active (publish now)</option>
          </select>
        )}
      </Field>
      <Field label="Description" hint="Optional" className="md:col-span-2">
        {(id, hint) => (
          <textarea
            id={id}
            aria-describedby={hint}
            rows={2}
            maxLength={2000}
            value={values.description}
            onChange={(event) => set("description", event.target.value)}
            className={`${inputClass} h-auto py-2`}
          />
        )}
      </Field>
      <FormDialogActions
        className="md:col-span-2"
        submitLabel={
          create.isPending ? "Posting…" : intent === "sell" ? "Post offer" : "Post inquiry"
        }
        onCancel={onCancel}
      />
    </form>
  );
}

/** Search trader accounts by name or email and pick one. */
function TraderPicker({
  intent,
  value,
  onChange,
  error,
}: {
  intent: "sell" | "buy";
  value: AdminUser | null;
  onChange: (user: AdminUser | null) => void;
  error: string | undefined;
}) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(text.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [text]);
  const results = useQuery({
    queryKey: queryKeys.admin.users({ q, status: "Active", picker: true }),
    queryFn: () => fetchAdminUsers({ q: q || undefined, status: "Active" }),
    enabled: !value,
  });
  const label = intent === "sell" ? "Seller" : "Buyer";

  return (
    <div className="md:col-span-2">
      <p className="mb-1.5 block text-sm font-medium text-t-ink" id="trader-label">
        {label}
      </p>
      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-t-primary/40 bg-t-soft px-3 py-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-medium text-t-ink">
              {value.display_name}
              {value.verified && (
                <BadgeCheck className="h-4 w-4 text-t-success" aria-label="Verified" />
              )}
            </p>
            <p className="truncate text-xs text-t-muted">
              {value.email ?? "Legacy profile"} · {TRADER_ROLE_LABELS[value.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-sm text-t-primary hover:underline"
          >
            Change
          </button>
        </div>
      ) : (
        <>
          <label className="flex h-10 items-center gap-2 rounded-lg border border-t-border bg-t-surface px-3 text-t-muted focus-within:ring-2 focus-within:ring-t-primary">
            <Search className="h-4 w-4" aria-hidden />
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Search trader by name or email"
              aria-labelledby="trader-label"
              aria-describedby={error ? "trader-error" : undefined}
              className="min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none"
            />
          </label>
          <ul
            className="mt-1.5 max-h-44 overflow-y-auto rounded-lg border border-t-border"
            aria-label={`${label} matches`}
          >
            {results.isPending ? (
              <li className="px-3 py-2 text-sm text-t-muted">Searching…</li>
            ) : (results.data?.items.length ?? 0) === 0 ? (
              <li className="px-3 py-2 text-sm text-t-muted">No active accounts match.</li>
            ) : (
              results.data!.items.slice(0, 8).map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    data-compact
                    onClick={() => onChange(user)}
                    disabled={!allows(user, intent)}
                    title={
                      allows(user, intent)
                        ? undefined
                        : "This account cannot post this kind of listing"
                    }
                    className={cn(
                      "flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-t-bg disabled:cursor-not-allowed disabled:opacity-50",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-t-ink">
                        {user.display_name}
                        {user.verified && (
                          <BadgeCheck
                            className="h-3.5 w-3.5 text-t-success"
                            aria-label="Verified"
                          />
                        )}
                      </span>
                      <span className="block truncate text-xs text-t-muted">
                        {user.email ?? "Legacy profile · not claimed"}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-t-muted">
                      {TRADER_ROLE_LABELS[user.role]}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </>
      )}
      {error && (
        <p id="trader-error" className="mt-1 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
      {value && !error && (
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-t-muted">
          <Check className="h-3 w-3" aria-hidden /> The listing will belong to this account.
        </p>
      )}
    </div>
  );
}
