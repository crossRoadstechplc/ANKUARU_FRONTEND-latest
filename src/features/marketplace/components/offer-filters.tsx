import type { ReactNode } from "react";

import {
  bilingual,
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_PRODUCTS,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
  POST_INTENTS,
} from "@/features/marketplace/data/commodity-taxonomy";
import type {
  CategoryId,
  CoffeeGrade,
  CoffeeProcess,
  CoffeeRegion,
  CoffeeTransaction,
  OfferSearch,
} from "@/features/marketplace/types/commodity";
import { DebouncedNumberInput } from "@/features/marketplace/components/browse/debounced-number-input";

const field =
  "w-full min-h-12 rounded-xl border border-t-border bg-t-surface px-3 py-2.5 text-base font-medium outline-none focus:ring-2 focus:ring-t-primary sm:text-sm";

type OfferFiltersProps = {
  filters: OfferSearch;
  onChange: (next: OfferSearch) => void;
  resultCount: number;
  showAdvanced?: boolean;
  /** When true, Intent is controlled by sticky segments outside the form. */
  hideIntent?: boolean;
  hideCategory?: boolean;
  hideRegion?: boolean;
  showResultCount?: boolean;
};

export function OfferFilters({
  filters,
  onChange,
  resultCount,
  showAdvanced = false,
  hideIntent = false,
  hideCategory = false,
  hideRegion = false,
  showResultCount = true,
}: OfferFiltersProps) {
  const patch = (partial: OfferSearch) => onChange({ ...filters, ...partial });

  const category = filters.category && filters.category !== "all" ? filters.category : undefined;

  const products =
    category === "coffee"
      ? COFFEE_PRODUCTS
      : category
        ? getProductsForCategory(category)
        : COFFEE_PRODUCTS;

  return (
    <div className="space-y-5">
      {showResultCount && <p className="text-sm text-t-muted">{resultCount} results</p>}

      {!hideIntent && (
        <Field label="Intent">
          <select
            value={filters.intent ?? "all"}
            onChange={(e) =>
              patch({
                ...filters,
                intent: e.target.value as NonNullable<OfferSearch["intent"]>,
              })
            }
            className={field}
          >
            <option value="all">All</option>
            {POST_INTENTS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      {!hideCategory && (
        <Field label="Category">
          <select
            value={filters.category ?? "all"}
            onChange={(e) =>
              patch({
                ...filters,
                category: e.target.value as CategoryId | "all",
                product: "all",
              })
            }
            className={field}
          >
            <option value="all">All</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {bilingual(c.name, c.nameAm)}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Product">
        <select
          value={filters.product ?? "all"}
          onChange={(e) => patch({ ...filters, product: e.target.value })}
          className={field}
        >
          <option value="all">All products</option>
          {products.map((p) => (
            <option key={`${p.categoryId}-${p.id}`} value={p.id}>
              {p.nameAm ? bilingual(p.name, p.nameAm) : p.name}
            </option>
          ))}
        </select>
      </Field>

      {!hideRegion && (
        <Field label="Region">
          <select
            value={filters.region ?? "all"}
            onChange={(e) =>
              patch({
                ...filters,
                region: e.target.value as CoffeeRegion | "all",
              })
            }
            className={field}
          >
            <option value="all">All regions</option>
            {COFFEE_REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      {showAdvanced && (
        <div className="space-y-5 border-t border-t-border pt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">More filters</p>
          <Field label="Max price (USD)">
            <DebouncedNumberInput
              inputMode="decimal"
              min={0}
              value={filters.priceMax ?? ""}
              onCommit={(value) => patch({ ...filters, priceMax: value })}
              placeholder="e.g. 2500"
              className={field}
            />
          </Field>
          <Field label="Status">
            <select
              value={filters.status ?? "active-only"}
              onChange={(e) =>
                patch({ ...filters, status: e.target.value as NonNullable<OfferSearch["status"]> })
              }
              className={field}
            >
              <option value="active-only">Active only</option>
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Closing Soon">Closing soon</option>
              <option value="Expired">Expired</option>
              <option value="Closed">Closed</option>
            </select>
          </Field>
          <Field label="Grade">
            <select
              value={filters.grade ?? "all"}
              onChange={(e) =>
                patch({
                  ...filters,
                  grade: e.target.value as CoffeeGrade | "all",
                })
              }
              className={field}
            >
              <option value="all">All</option>
              {COFFEE_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Process">
            <select
              value={filters.process ?? "all"}
              onChange={(e) =>
                patch({
                  ...filters,
                  process: e.target.value as CoffeeProcess | "all",
                })
              }
              className={field}
            >
              <option value="all">All</option>
              {COFFEE_PROCESSES.map((p) => (
                <option key={p.id} value={p.id}>
                  {bilingual(p.name, p.nameAm)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Transaction">
            <select
              value={filters.transaction ?? "all"}
              onChange={(e) =>
                patch({
                  ...filters,
                  transaction: e.target.value as CoffeeTransaction | "all",
                })
              }
              className={field}
            >
              <option value="all">All</option>
              {COFFEE_TRANSACTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {bilingual(t.name, t.nameAm)}
                </option>
              ))}
            </select>
          </Field>
          <label className="flex min-h-12 items-center gap-3 rounded-xl border border-t-border bg-t-surface px-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={filters.verified === "yes"}
              onChange={(e) =>
                patch({
                  ...filters,
                  verified: e.target.checked ? "yes" : "all",
                })
              }
              className="h-4 w-4 accent-[var(--t-primary)]"
            />
            Verified supplier
          </label>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-wide text-t-muted">
      {label}
      <div className="mt-1.5 normal-case tracking-normal text-t-ink">{children}</div>
    </label>
  );
}
