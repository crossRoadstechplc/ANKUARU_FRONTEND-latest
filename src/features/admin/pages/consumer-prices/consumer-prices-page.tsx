import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { cn } from "@/shared/lib/utils";

import { EnterPricesPanel } from "./enter-prices-panel";
import { PriceItemsPanel, PriceLocationsPanel } from "./price-catalog-panels";
import { PriceHistoryPanel } from "./price-history-panel";

export type ConsumerPricesTab = "enter" | "history" | "items" | "places";

const TABS: { value: ConsumerPricesTab; label: string }[] = [
  { value: "enter", label: "Enter prices" },
  { value: "history", label: "History" },
  { value: "items", label: "Items" },
  { value: "places", label: "Places" },
];

/**
 * Staff side of the public Prices page: enter a month's prices in one grid,
 * correct or remove past ones, and keep the item and place lists.
 */
export function ConsumerPricesPage({
  tab,
  onTab,
}: {
  tab: ConsumerPricesTab;
  onTab: (tab: ConsumerPricesTab) => void;
}) {
  return (
    <>
      <AdminPageHeader
        title="Consumer prices"
        description="Reference prices for fuel, food and more, shown to everyone on the public Prices page. Every price needs a source."
      />
      <nav
        aria-label="Consumer prices"
        className="mb-5 flex gap-1 overflow-x-auto border-b border-t-border"
      >
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-current={tab === item.value ? "page" : undefined}
            onClick={() => onTab(item.value)}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              tab === item.value
                ? "border-t-primary text-t-ink"
                : "border-transparent text-t-ink/70 hover:text-t-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {tab === "enter" && <EnterPricesPanel />}
      {tab === "history" && <PriceHistoryPanel />}
      {tab === "items" && <PriceItemsPanel />}
      {tab === "places" && <PriceLocationsPanel />}
    </>
  );
}
