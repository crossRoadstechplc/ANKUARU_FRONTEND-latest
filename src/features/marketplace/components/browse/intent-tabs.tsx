import { OFFER_INTENTS } from "@/features/marketplace/components/offers-sidebar";
import type { IntentCounts } from "@/features/marketplace/hooks/use-browse-offers";
import type { OfferSearch } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

type Intent = NonNullable<OfferSearch["intent"]>;

const KEY_STEPS: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index + count - 1) % count,
  Home: () => 0,
  End: (_, count) => count - 1,
};

/** All / sell offers / buy requests, as a keyboard-navigable tab list. */
export function IntentTabs({
  intent,
  counts,
  onChange,
}: {
  intent: OfferSearch["intent"];
  counts: IntentCounts;
  onChange: (intent: Intent) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Listing type"
      className="flex min-w-0 max-w-full gap-1 overflow-x-auto ank-rail"
    >
      {OFFER_INTENTS.map((tab, index) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={intent === tab.id}
          tabIndex={intent === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => {
            const step = KEY_STEPS[event.key];
            if (!step) return;
            const nextIndex = step(index, OFFER_INTENTS.length);
            event.preventDefault();
            event.currentTarget.parentElement?.querySelectorAll("button")[nextIndex]?.focus();
            onChange(OFFER_INTENTS[nextIndex]!.id);
          }}
          className={cn(
            "min-h-10 shrink-0 border-b-2 px-2 text-xs transition-colors sm:px-3",
            intent === tab.id
              ? "border-t-primary font-semibold text-t-primary"
              : "border-transparent text-t-muted hover:text-t-ink",
          )}
        >
          {tab.label}{" "}
          <span className="ml-0.5 font-normal tabular-nums text-t-muted">({counts[tab.id]})</span>
        </button>
      ))}
    </div>
  );
}
