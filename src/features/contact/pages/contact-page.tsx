import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, FileText, Store, type LucideIcon } from "lucide-react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";

import { ContactDetails } from "../components/contact-details";
import { ContactForm } from "../components/contact-form";
import type { ContactTopic } from "../data/topics";

const SHORTCUTS: { icon: LucideIcon; title: string; text: string; to: string }[] = [
  {
    icon: Store,
    title: "Buying or selling?",
    text: "Post a listing or browse offers; inquiries go straight to the trader.",
    to: "/explore/offers",
  },
  {
    icon: BadgeCheck,
    title: "Getting verified",
    text: "Verify your business from your profile to earn the verified badge.",
    to: "/dashboard/profile",
  },
  {
    icon: FileText,
    title: "Tenders and documents",
    text: "Open tenders and trade documents, with deadlines and how to apply.",
    to: "/tenders",
  },
];

/** Contact us: a form that reaches the staff inbox, and the team's other channels. */
export function ContactPage({ topic }: { topic?: ContactTopic | undefined }) {
  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <section className="page-container pt-6 sm:pt-8">
          <div className="rounded-3xl bg-t-deep px-6 py-10 text-white sm:px-10 sm:py-12">
            <p className="text-sm font-semibold uppercase tracking-wider text-t-money">
              Contact us
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              How can we help?
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              Questions about buying, selling, verification or partnerships: send us a message and
              our team will get back to you.
            </p>
          </div>
        </section>

        <section className="page-container mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <ContactForm initialTopic={topic ?? "general"} />
          <ContactDetails />
        </section>

        <section className="page-container mt-12" aria-labelledby="contact-shortcuts">
          <h2
            id="contact-shortcuts"
            className="font-display text-xl font-bold text-t-ink sm:text-2xl"
          >
            You might find it faster here
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {SHORTCUTS.map(({ icon: Icon, title, text, to }) => (
              <li key={title}>
                <Link
                  to={to as "/"}
                  className="group flex h-full flex-col rounded-2xl border border-t-border bg-t-surface p-5 transition hover:border-t-primary/50 hover:shadow-md"
                >
                  <Icon className="h-6 w-6 text-t-primary" aria-hidden />
                  <h3 className="mt-3 font-semibold text-t-ink group-hover:text-t-primary">
                    {title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-t-muted">{text}</p>
                  <ArrowRight
                    className="mt-auto h-4 w-4 pt-0 text-t-primary transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </MarketplaceShell>
  );
}
