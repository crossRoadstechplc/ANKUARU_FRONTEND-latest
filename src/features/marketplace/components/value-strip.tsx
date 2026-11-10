import { MessageSquare, Search, SlidersHorizontal } from "lucide-react";

import { Reveal } from "@/shared/components/reveal";

const steps = [
  {
    icon: Search,
    number: "01",
    title: "Discover",
    body: "Find offers and buyer requirements.",
  },
  {
    icon: MessageSquare,
    number: "02",
    title: "Send an inquiry",
    body: "Contact a trader about an opportunity.",
  },
  {
    icon: SlidersHorizontal,
    number: "03",
    title: "Discuss terms",
    body: "Clarify specifications, price, and delivery.",
  },
];

export function ValueStrip() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-y border-t-border bg-t-surface/70 py-11 sm:py-14"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <h2
            id="how-it-works-heading"
            className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            How ANKUARU works
          </h2>
        </Reveal>
        <div className="mt-7 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <Reveal key={step.title} delay={index}>
              <article className="flex h-full gap-4 rounded-2xl border border-t-border bg-t-surface p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
                  <step.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-[10px] font-bold tracking-widest text-t-muted">
                    {step.number}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-t-muted">{step.body}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
