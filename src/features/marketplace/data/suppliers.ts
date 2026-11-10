import type { Supplier } from "@/features/marketplace/types/marketplace";
import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";
import { demoSuppliers } from "@/shared/data/demo";

export const suppliers: Supplier[] = DEMO_DATA_ENABLED ? demoSuppliers : [];
