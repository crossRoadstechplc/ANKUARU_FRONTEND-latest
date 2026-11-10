import { ShoppingBag, Store } from "lucide-react";

import { POST_INTENTS } from "@/features/marketplace/data/commodity-taxonomy";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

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
    <div className="space-y-3">
      <p className="text-sm text-t-muted">What do you want to do?</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const active = intent === opt.id;
          const Icon = opt.id === "buy" ? ShoppingBag : Store;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChoose(opt.id)}
              className={cn(
                "ank-btn flex min-h-[7.5rem] flex-col items-start gap-2 rounded-2xl px-4 py-4 text-left",
                active
                  ? "bg-emerald-700 text-white shadow-sm hover:bg-emerald-800"
                  : "border border-t-border bg-t-bg text-t-ink hover:border-emerald-700",
              )}
            >
              <span
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-xl",
                  active ? "bg-white/20" : "bg-t-surface text-emerald-700",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-base font-bold tracking-tight">I want to {opt.name}</span>
              <span
                className={cn(
                  "text-xs font-medium leading-snug",
                  active ? "text-white/80" : "text-t-muted",
                )}
              >
                {opt.id === "buy" ? "Tell sellers what you need" : "Show buyers what is available"}
                <span className="mt-0.5 block opacity-90">{opt.nameAm}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
