import { BellRing, type LucideIcon, ShoppingBag, Store } from "lucide-react";
import type { AlertDraft } from "@/features/dashboard/hooks/use-alert-draft";
import { POST_INTENTS } from "@/features/marketplace/data/commodity-taxonomy";
import { cn } from "@/shared/lib/utils";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

const INTENT_CARDS: {
  id: "any" | "buy" | "sell";
  title: MessageKey;
  detail: MessageKey;
  nameAm?: string | undefined;
  icon: LucideIcon;
}[] = [
  {
    id: "sell",
    title: "al.card.buy",
    detail: "al.card.buyDetail",
    nameAm: POST_INTENTS.find((intent) => intent.id === "buy")?.nameAm,
    icon: ShoppingBag,
  },
  {
    id: "buy",
    title: "al.card.sell",
    detail: "al.card.sellDetail",
    nameAm: POST_INTENTS.find((intent) => intent.id === "sell")?.nameAm,
    icon: Store,
  },
  { id: "any", title: "al.card.both", detail: "al.card.bothDetail", icon: BellRing },
];

/** Step 1: offers, requests or both. Picking one moves on. */
export function IntentStep({ form, onPicked }: { form: AlertDraft; onPicked: () => void }) {
  const { draft, set } = form;
  const { language, t } = useLanguage();
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {INTENT_CARDS.map((card) => {
          const active = (draft.intent ?? "any") === card.id;
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                set("intent", card.id === "any" ? null : card.id);
                window.setTimeout(onPicked, 220);
              }}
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
              <span className="text-base font-bold tracking-tight">{t(card.title)}</span>
              <span
                className={cn(
                  "text-xs font-medium leading-snug",
                  active ? "text-white/80" : "text-t-muted",
                )}
              >
                {t(card.detail)}
                {/* The Amharic name accompanies the English interface only. */}
                {language === "en" && card.nameAm ? (
                  <span className="mt-0.5 block opacity-90">{card.nameAm}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
