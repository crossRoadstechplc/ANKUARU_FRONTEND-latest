import type { RfqOpportunity } from "@/features/marketplace/types/marketplace";
import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";
import { demoRfqs } from "@/shared/data/demo";

export const rfqs: RfqOpportunity[] = DEMO_DATA_ENABLED ? demoRfqs : [];
