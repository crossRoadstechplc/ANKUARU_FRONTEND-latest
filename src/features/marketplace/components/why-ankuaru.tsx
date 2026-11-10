import { Eye, FileText, Link2, MessageSquare, Network, ShieldCheck } from "lucide-react";

import { Reveal } from "@/shared/components/reveal";

const points = [
  { icon: Eye, title: "Transparent coffee specifications" },
  { icon: Network, title: "Easier supplier discovery" },
  { icon: FileText, title: "Structured RFQ opportunities" },
  { icon: Link2, title: "Direct buyer–seller connections" },
  { icon: MessageSquare, title: "Organized commercial negotiation" },
  { icon: ShieldCheck, title: "Clearer trade communication" },
];

export function WhyAnkuaru() {
  return (
    <section
      id="about"
      className="scroll-mt-20 bg-t-surface/60 py-14"
      aria-labelledby="why-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <p className="text-xs font-bold uppercase tracking-widest text-t-ink/45">Why ANKUARU</p>
          <h2
            id="why-heading"
            className="mt-2 font-display text-3xl font-bold text-t-primary sm:text-4xl"
          >
            Built for clearer coffee trade
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-t-ink/65 sm:text-base">
            ANKUARU helps buyers and suppliers find each other with structured lot data and
            commercial requests — demonstration experience only.
          </p>
        </Reveal>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {points.map((point) => (
            <li
              key={point.title}
              className="flex gap-4 rounded-2xl bg-t-surface p-5 ring-1 ring-t-border"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-t-success font-bold text-t-surface">
                <point.icon className="h-5 w-5" aria-hidden />
              </span>
              <p className="font-bold text-t-primary">{point.title}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
