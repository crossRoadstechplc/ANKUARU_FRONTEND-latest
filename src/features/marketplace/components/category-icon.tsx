import {
  mdiBarley,
  mdiCarrot,
  mdiChiliHot,
  mdiCoffee,
  mdiFruitCitrus,
  mdiOil,
  mdiPackageVariant,
  mdiSeed,
  mdiSprout,
  mdiViewGrid,
  mdiWall,
} from "@mdi/js";

import { cn } from "@/shared/lib/utils";
import type { CategoryId } from "@/features/marketplace/types/commodity";

/**
 * The commodity icons and colours of the mobile app (Material Design Icons,
 * mobile/src/components/commodity-icon.tsx), so both apps look the same.
 */
const CATEGORY_LOOK: Record<CategoryId, { path: string; tint: string; bg: string }> = {
  coffee: { path: mdiCoffee, tint: "#7a4a2a", bg: "#f6ece4" },
  "spices-herbs": { path: mdiChiliHot, tint: "#c2410c", bg: "#ffedd5" },
  "pulses-legumes": { path: mdiSeed, tint: "#a16207", bg: "#fef3c7" },
  vegetables: { path: mdiCarrot, tint: "#ea580c", bg: "#ffedd5" },
  "oil-seeds": { path: mdiOil, tint: "#b45309", bg: "#fef3c7" },
  "fruit-crops": { path: mdiFruitCitrus, tint: "#16a34a", bg: "#dcfce7" },
  "root-crops": { path: mdiSprout, tint: "#15803d", bg: "#e7f6e7" },
  "building-materials": { path: mdiWall, tint: "#475569", bg: "#e2e8f0" },
  "grains-cereals": { path: mdiBarley, tint: "#a16207", bg: "#fef9c3" },
};

const ALL_LOOK = { path: mdiViewGrid, tint: "currentColor", bg: "transparent" };
const FALLBACK = { path: mdiPackageVariant, tint: "currentColor", bg: "transparent" };

function lookFor(id: CategoryId | "all") {
  return id === "all" ? ALL_LOOK : (CATEGORY_LOOK[id] ?? FALLBACK);
}

/**
 * Just the icon. It is 1em square, so text-size classes (text-xl, text-7xl…)
 * size it like the emoji it replaces. `tinted` uses the commodity's colour;
 * otherwise it takes the surrounding text colour.
 */
export function CategoryGlyph({
  id,
  tinted = false,
  className,
}: {
  id: CategoryId | "all";
  tinted?: boolean;
  className?: string;
}) {
  const look = lookFor(id);
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      aria-hidden
      focusable="false"
      className={cn("inline-block shrink-0 align-[-0.125em]", className)}
      style={tinted ? { color: look.tint } : undefined}
    >
      <path d={look.path} fill="currentColor" />
    </svg>
  );
}

/** The icon in a round tile of the commodity's soft colour, as on the mobile app. */
export function CategoryBadge({
  id,
  active = false,
  className,
}: {
  id: CategoryId | "all";
  active?: boolean;
  /** Sets the size, e.g. "h-12 w-12 text-2xl". */
  className?: string;
}) {
  const look = lookFor(id);
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center rounded-full", className)}
      style={{
        backgroundColor: active
          ? "var(--t-primary, #e85e00)"
          : id === "all"
            ? "var(--t-soft, #fff3ea)"
            : look.bg,
        color: active ? "#ffffff" : id === "all" ? "var(--t-primary, #e85e00)" : look.tint,
      }}
    >
      <CategoryGlyph id={id} />
    </span>
  );
}
