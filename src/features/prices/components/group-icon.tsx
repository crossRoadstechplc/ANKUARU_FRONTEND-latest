import {
  Building2,
  Bus,
  Coffee,
  Fuel,
  GraduationCap,
  HeartPulse,
  House,
  LayoutGrid,
  Package,
  Shirt,
  Smartphone,
  Sparkles,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { PriceGroup } from "@/features/prices/api/prices.api";

const ICONS: Record<PriceGroup | "all", LucideIcon> = {
  all: LayoutGrid,
  fuel: Fuel,
  food: Wheat,
  drinks: Coffee,
  household: House,
  personal_care: Sparkles,
  health: HeartPulse,
  clothing: Shirt,
  goods: Package,
  transport: Bus,
  utilities: Zap,
  communication: Smartphone,
  housing: Building2,
  education: GraduationCap,
};

/** A small picture for each price group, beside its name. */
export function GroupIcon({ group, className }: { group: PriceGroup | "all"; className?: string }) {
  const Icon = ICONS[group];
  return <Icon className={className} aria-hidden />;
}
