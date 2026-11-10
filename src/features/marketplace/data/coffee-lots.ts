import type { CoffeeLot } from "@/features/marketplace/types/marketplace";
import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";
import { demoCoffeeLots } from "@/shared/data/demo";

/** Empty unless sample data is enabled (src/lib/demo-mode.ts). */
export const coffeeLots: CoffeeLot[] = DEMO_DATA_ENABLED ? demoCoffeeLots : [];
