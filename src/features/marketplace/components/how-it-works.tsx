import {
  Handshake,
  MessageSquare,
  PackagePlus,
  Search,
  Truck,
  type LucideIcon,
} from "lucide-react";

import type { MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";

type Step = { icon: LucideIcon; title: string; description: string };

const steps: Record<MarketplaceMode, Step[]> = {
  buy: [
    {
      icon: Search,
      title: "Find an offer",
      description: "Search or browse by commodity, origin and grade.",
    },
    {
      icon: MessageSquare,
      title: "Ask the seller",
      description: "Send an inquiry about samples, price or delivery. It's free.",
    },
    {
      icon: Handshake,
      title: "Agree and trade",
      description: "Settle terms directly with the seller. No middlemen.",
    },
  ],
  sell: [
    {
      icon: PackagePlus,
      title: "Post your offer",
      description: "Add the commodity, quantity and price. It takes about two minutes.",
    },
    {
      icon: MessageSquare,
      title: "Hear from buyers",
      description: "Buyers send inquiries. You can also answer their open requests.",
    },
    {
      icon: Truck,
      title: "Agree and deliver",
      description: "Settle terms directly with the buyer and arrange delivery.",
    },
  ],
};

export function HowItWorks({ mode }: { mode: MarketplaceMode }) {
  return (
    <section id="how-it-works" className="scroll-mt-24 py-8 sm:py-10" aria-labelledby="how-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2
          id="how-heading"
          className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {mode === "buy" ? "How buying works" : "How selling works"}
        </h2>
        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {steps[mode].map((step, i) => (
            <li key={step.title} className="rounded-xl border border-t-border bg-t-surface p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-t-soft text-t-primary">
                  <step.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-base font-bold text-t-ink">
                  {i + 1}. {step.title}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-t-ink/75">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
