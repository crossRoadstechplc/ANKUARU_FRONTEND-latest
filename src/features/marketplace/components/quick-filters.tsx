import { BadgeCheck, Droplets, Star, Timer, Truck, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import type { OfferSearch } from "@/features/marketplace/types/commodity";

type QuickFilter = {
  id: string;
  label: string;
  icon: LucideIcon;
  isActive: (filters: OfferSearch) => boolean;
  /** Returns the filters with this quick filter toggled. */
  toggle: (filters: OfferSearch, active: boolean) => OfferSearch;
  /** Commodity views the filter makes sense in; omitted means every view. */
  categories?: NonNullable<OfferSearch["category"]>[];
};

/** Grades and processing methods are coffee terms. */
const COFFEE_VIEWS: NonNullable<OfferSearch["category"]>[] = ["all", "coffee"];

const QUICK_FILTERS: QuickFilter[] = [
  {
    id: "verified",
    label: "Verified only",
    icon: BadgeCheck,
    isActive: (f) => f.verified === "yes",
    toggle: (f, active) => ({ ...f, verified: active ? "all" : "yes" }),
  },
  {
    id: "ready",
    label: "Ready to ship",
    icon: Truck,
    isActive: (f) => f.ready === "yes",
    toggle: (f, active) => ({ ...f, ready: active ? "all" : "yes" }),
  },
  {
    id: "grade-1",
    label: "Grade 1",
    icon: Star,
    isActive: (f) => f.grade === "1",
    toggle: (f, active) => ({ ...f, grade: active ? "all" : "1" }),
    categories: COFFEE_VIEWS,
  },
  {
    id: "washed",
    label: "Washed",
    icon: Droplets,
    isActive: (f) => f.process === "washed",
    toggle: (f, active) => ({ ...f, process: active ? "all" : "washed" }),
    categories: COFFEE_VIEWS,
  },
  {
    id: "closing",
    label: "Closing soon",
    icon: Timer,
    isActive: (f) => f.status === "Closing Soon",
    toggle: (f, active) => ({ ...f, status: active ? "active-only" : "Closing Soon" }),
  },
];

export function QuickFilters({
  filters,
  onChange,
}: {
  filters: OfferSearch;
  onChange: (next: OfferSearch) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Quick filters"
      className="mt-3 flex gap-2 overflow-x-auto pb-1 ank-rail"
    >
      {QUICK_FILTERS.map(({ id, label, icon: Icon, isActive, toggle, categories }) => {
        const active = isActive(filters);
        // An active filter stays visible so it can still be switched off.
        if (!active && categories && !categories.includes(filters.category ?? "all")) return null;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(toggle(filters, active))}
            className={cn(
              "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors",
              active
                ? "border-t-primary bg-t-primary text-white"
                : "border-t-border bg-t-surface text-t-ink hover:border-t-primary/40 hover:text-t-primary",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
