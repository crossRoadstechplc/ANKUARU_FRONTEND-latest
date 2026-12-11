import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  FileText,
  Handshake,
  LifeBuoy,
  Megaphone,
  Store,
  type LucideIcon,
} from "lucide-react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";

import { ContactDetails } from "../components/contact-details";
import { ContactForm } from "../components/contact-form";
import type { ContactTopic } from "../data/topics";

const ENQUIRY_AREAS: { icon: LucideIcon; title: string; text: string; topic: ContactTopic }[] = [
  {
    icon: LifeBuoy,
    title: "Account support",
    text: "Sign-in, listings, inquiries and anything else about using the platform.",
    topic: "support",
  },
  {
    icon: BadgeCheck,
    title: "Verification and onboarding",
    text: "Business verification (KYC), documentation and getting your team set up.",
    topic: "verification",
  },
  {
    icon: Handshake,
    title: "Partnerships",
    text: "Cooperatives, associations, institutions and service providers looking to work with us.",
    topic: "partnership",
  },
  {
    icon: Megaphone,
    title: "Advertising",
    text: "Reach exporters, buyers and traders through placements on ANKUARU.",
    topic: "advertising",
  },
];

const RESOURCES: { icon: LucideIcon; title: string; text: string; to: string }[] = [
  {
    icon: Store,
    title: "Marketplace",
    text: "Browse live offers and requests, or publish a listing. Inquiries go directly to the trader.",
    to: "/explore/offers",
  },
  {
    icon: BadgeCheck,
    title: "Business verification",
    text: "Submit your verification from your profile to earn the verified badge.",
    to: "/dashboard/profile",
  },
  {
    icon: FileText,
    title: "Tenders",
    text: "Open procurement calls, with deadlines and submission requirements.",
    to: "/tenders",
  },
];

const EYEBROW = "text-xs font-semibold uppercase tracking-[0.14em]";
const HEADING = "mt-3 font-display text-2xl font-bold leading-tight text-t-ink sm:text-3xl";

/** Contact us: enquiry areas, a form that reaches the staff inbox, and the team's other channels. */
export function ContactPage({ topic }: { topic?: ContactTopic | undefined }) {
  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <section className="page-container pt-6 sm:pt-8">
          <div className="rounded-3xl bg-t-deep px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
            <p className={`${EYEBROW} text-t-money`}>Contact</p>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              Talk to the ANKUARU team
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              Whether you are sourcing, selling, onboarding your business or exploring a
              partnership, tell us what you need and the right member of our team will respond.
            </p>
          </div>
        </section>

        <section className="page-container mt-16" aria-labelledby="contact-areas">
          <div className="max-w-2xl">
            <p className={`${EYEBROW} text-t-primary`}>How we can help</p>
            <h2 id="contact-areas" className={HEADING}>
              Choose the area that fits your enquiry
            </h2>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ENQUIRY_AREAS.map(({ icon: Icon, title, text, topic: areaTopic }) => (
              <li key={areaTopic}>
                <Link
                  to="/contact"
                  search={{ topic: areaTopic }}
                  hash="enquiry-form"
                  resetScroll={false}
                  className={`group flex h-full flex-col rounded-2xl border bg-t-surface p-6 transition hover:border-t-primary/50 hover:shadow-md ${
                    topic === areaTopic ? "border-t-primary" : "border-t-border"
                  }`}
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold text-t-ink group-hover:text-t-primary">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-t-muted">{text}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-t-primary">
                    Start an enquiry
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="enquiry-form"
          className="page-container mt-12 grid scroll-mt-24 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
        >
          {/* Remounts when an enquiry area is picked, so the form opens on that topic. */}
          <ContactForm key={topic ?? "general"} initialTopic={topic ?? "general"} />
          <ContactDetails />
        </section>

        <section className="page-container mt-16" aria-labelledby="contact-resources">
          <div className="max-w-2xl">
            <p className={`${EYEBROW} text-t-primary`}>Self-service</p>
            <h2 id="contact-resources" className={HEADING}>
              Find answers faster
            </h2>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {RESOURCES.map(({ icon: Icon, title, text, to }) => (
              <li key={title}>
                <Link
                  to={to as "/"}
                  className="group flex h-full flex-col rounded-2xl border border-t-border bg-t-surface p-6 transition hover:border-t-primary/50 hover:shadow-md"
                >
                  <Icon className="h-6 w-6 text-t-primary" aria-hidden />
                  <h3 className="mt-4 font-semibold text-t-ink group-hover:text-t-primary">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-t-muted">{text}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-t-primary">
                    Open
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </MarketplaceShell>
  );
}
