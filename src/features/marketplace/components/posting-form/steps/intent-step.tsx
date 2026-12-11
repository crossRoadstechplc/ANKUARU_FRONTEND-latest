import { Check, ShoppingBag, Store } from "lucide-react";

import { POST_INTENTS } from "@/features/marketplace/data/commodity-taxonomy";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

import { StepHeader } from "../form-field";

const COPY: Record<PostIntent, { title: string; text: string }> = {
  buy: { title: "Buy request", text: "Tell sellers what you need, in what quantity and when." },
  sell: {
    title: "Sell offer",
    text: "Show buyers the product, grade and volume you have available.",
  },
};

export function IntentStep({
  intent,
  onChoose,
  allowedIntents,
}: {
  intent: PostIntent | "";
  onChoose: (intent: PostIntent) => void;
  allowedIntents: readonly PostIntent[];
}) {
  const options = POST_INTENTS.filter((option) => allowedIntents.includes(option.id));

  return (
    <div>
      <StepHeader
        title="What would you like to post?"
        description="Choose the type of listing. You can add several products in the next step."
      />
      <div role="radiogroup" aria-label="Listing type" className="grid gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const active = intent === opt.id;
          const Icon = opt.id === "buy" ? ShoppingBag : Store;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChoose(opt.id)}
              className={cn(
                "group relative flex flex-col items-start gap-3 rounded-xl border bg-t-surface p-5 text-left transition",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-t-primary/15",
                active
                  ? "border-t-primary ring-1 ring-t-primary"
                  : "border-t-border hover:border-t-primary/50 hover:shadow-sm",
              )}
            >
              <span
                className={cn(
                  "absolute right-4 top-4 grid size-5 place-items-center rounded-full border transition",
                  active ? "border-t-primary bg-t-primary text-white" : "border-t-border",
                )}
                aria-hidden
              >
                {active && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className="grid size-10 place-items-center rounded-lg bg-t-primary/10 text-t-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold text-t-ink">{COPY[opt.id].title}</span>
                <span className="mt-1 block text-sm leading-6 text-t-muted">
                  {COPY[opt.id].text}
                </span>
                <span className="mt-1 block text-xs text-t-muted/80">{opt.nameAm}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
