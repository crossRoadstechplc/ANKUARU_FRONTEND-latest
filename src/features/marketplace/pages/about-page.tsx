import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  FileText,
  Globe2,
  Handshake,
  Landmark,
  LineChart,
  Lock,
  Mail,
  MessagesSquare,
  Newspaper,
  Scale,
  Search,
  Sprout,
  Store,
  type LucideIcon,
} from "lucide-react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";

type Item = { icon: LucideIcon; title: string; text: string };

const AT_A_GLANCE: { label: string; value: string }[] = [
  { label: "Commodities", value: "Coffee, sesame, pulses, spices and grains" },
  { label: "Markets", value: "Domestic trade and export" },
  { label: "Counterparties", value: "Identity-reviewed, verified traders" },
  { label: "Access", value: "Free to list and to inquire" },
];

const SEGMENTS: Item[] = [
  {
    icon: Sprout,
    title: "Exporters and suppliers",
    text: "List lots by grade, origin, process and volume, and reach serious buyers without intermediaries.",
  },
  {
    icon: Globe2,
    title: "Importers and roasters",
    text: "Source Ethiopian commodities against clear specifications, and engage suppliers directly.",
  },
  {
    icon: Building2,
    title: "Cooperatives and unions",
    text: "Represent member production in an open market and build lasting relationships with buyers.",
  },
  {
    icon: Landmark,
    title: "Institutions and procurement",
    text: "Publish tenders, follow market conditions and reach a qualified community of traders.",
  },
];

const PLATFORM: (Item & { to: string })[] = [
  {
    icon: Store,
    title: "Marketplace",
    text: "Structured sell offers and buy requests, searchable by commodity, grade, origin and volume.",
    to: "/explore/offers",
  },
  {
    icon: Newspaper,
    title: "Market insights",
    text: "News, export notes and analysis to support pricing and planning decisions.",
    to: "/news",
  },
  {
    icon: FileText,
    title: "Tenders",
    text: "Procurement calls from buyers and institutions, with deadlines and submission details.",
    to: "/tenders",
  },
  {
    icon: CalendarDays,
    title: "Events",
    text: "Trade fairs, cuppings and industry forums, with dates, venues and directions.",
    to: "/events",
  },
  {
    icon: LineChart,
    title: "Forex rates",
    text: "Daily USD/ETB buying and selling rates from each bank, with their history.",
    to: "/forex",
  },
];

const TRUST: Item[] = [
  {
    icon: BadgeCheck,
    title: "Verified counterparties",
    text: "Our team reviews trader identities before granting verified status, so verified traders are clearly marked across the platform.",
  },
  {
    icon: MessagesSquare,
    title: "Direct, documented engagement",
    text: "Inquiries go straight to the listing owner and stay on record, so every conversation has a clear history.",
  },
  {
    icon: Scale,
    title: "Moderated listings",
    text: "Listings are reviewed against marketplace standards, keeping offers specific, accurate and relevant.",
  },
  {
    icon: Lock,
    title: "Account security",
    text: "Secure sign-in and role-based access protect trader accounts and administrative functions.",
  },
];

const STEPS: Item[] = [
  {
    icon: Search,
    title: "Discover",
    text: "Search live offers and requests, or publish your own listing at no cost.",
  },
  {
    icon: Handshake,
    title: "Engage",
    text: "Send an inquiry and agree terms directly with the counterparty.",
  },
  {
    icon: BadgeCheck,
    title: "Transact with confidence",
    text: "Work with verified traders and keep a clear record of every exchange.",
  },
];

/** Who ANKUARU is, who it serves, what it offers and how to reach the team. */
export function AboutPage() {
  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <Hero />

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-mission">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Eyebrow>Our purpose</Eyebrow>
              <h2 id="about-mission" className={HEADING}>
                Making Ethiopian commodity trade open, transparent and efficient
              </h2>
            </div>
            <div className="space-y-6 lg:col-span-7">
              <div className="border-l-2 border-t-primary pl-5">
                <h3 className="font-semibold text-t-ink">Mission</h3>
                <p className="mt-2 text-base leading-8 text-t-ink/85">
                  To give farmers, cooperatives, exporters and buyers a single, trusted place to
                  find the right partner, understand the market and act on it, whether they trade a
                  single lot or supply buyers year round.
                </p>
              </div>
              <div className="border-l-2 border-t-money pl-5">
                <h3 className="font-semibold text-t-ink">Vision</h3>
                <p className="mt-2 text-base leading-8 text-t-ink/85">
                  A market where Ethiopian producers reach buyers worldwide on fair terms, with the
                  information and confidence that well-functioning markets depend on.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-segments">
          <SectionIntro
            id="about-segments"
            eyebrow="Who we serve"
            title="Built for every participant in the value chain"
          />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SEGMENTS.map((item) => (
              <li key={item.title} className={CARD}>
                <IconBadge icon={item.icon} />
                <h3 className="mt-4 font-display text-lg font-semibold text-t-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-t-muted">{item.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-platform">
          <SectionIntro
            id="about-platform"
            eyebrow="The platform"
            title="One platform for discovery, intelligence and opportunity"
            text="Everything a trading team needs to source, sell and stay informed, in one place."
          />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM.map(({ icon, title, text, to }) => (
              <li key={title}>
                <Link
                  to={to as "/"}
                  className={`${CARD} group flex h-full flex-col transition hover:border-t-primary/50 hover:shadow-md`}
                >
                  <IconBadge icon={icon} />
                  <h3 className="mt-4 font-display text-lg font-semibold text-t-ink group-hover:text-t-primary">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-t-muted">{text}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-t-primary">
                    Learn more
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

        <section className="mt-16 bg-t-soft py-16 sm:mt-20 sm:py-20" aria-labelledby="about-trust">
          <div className="page-container">
            <SectionIntro
              id="about-trust"
              eyebrow="Trust and governance"
              title="A marketplace you can rely on"
              text="Confidence in a counterparty is the foundation of every trade. These are the standards we hold the platform to."
            />
            <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {TRUST.map((item) => (
                <li key={item.title} className="flex gap-4">
                  <IconBadge icon={item.icon} />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-t-ink">{item.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-t-muted">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-how">
          <SectionIntro id="about-how" eyebrow="How it works" title="From discovery to deal" />
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((item, index) => (
              <li key={item.title} className={CARD}>
                <div className="flex items-center justify-between">
                  <IconBadge icon={item.icon} />
                  <span className="font-display text-sm font-semibold tabular-nums text-t-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-t-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-t-muted">{item.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <ContactSection />
      </main>
    </MarketplaceShell>
  );
}

const HEADING = "mt-3 font-display text-2xl font-bold leading-tight text-t-ink sm:text-3xl";
const CARD = "rounded-2xl border border-t-border bg-t-surface p-6";

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-t-primary">{children}</p>
  );
}

function SectionIntro({
  id,
  eyebrow,
  title,
  text,
}: {
  id: string;
  eyebrow: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className={HEADING}>
        {title}
      </h2>
      {text && <p className="mt-3 text-base leading-7 text-t-muted">{text}</p>}
    </div>
  );
}

function IconBadge({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
      <Icon className="h-5 w-5" aria-hidden />
    </span>
  );
}

function Hero() {
  return (
    <section className="page-container pt-6 sm:pt-8">
      <div className="overflow-hidden rounded-3xl bg-t-deep px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-t-money">
              About ANKUARU
            </p>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              The B2B trade platform for Ethiopian agricultural commodities
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              ANKUARU connects producers, exporters and buyers through verified listings, market
              intelligence and direct engagement, giving trading teams the tools to source and sell
              with confidence.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/explore/offers"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-t-money px-6 font-semibold text-t-deep transition hover:brightness-110"
              >
                Explore the marketplace
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/50 px-6 font-semibold text-white transition hover:bg-white/10"
              >
                <Mail className="h-4 w-4" aria-hidden />
                Talk to our team
              </Link>
            </div>
          </div>
          <dl className="divide-y divide-white/15 rounded-2xl border border-white/15 bg-white/5 lg:col-span-5">
            {AT_A_GLANCE.map(({ label, value }) => (
              <div key={label} className="px-5 py-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-white/60">
                  {label}
                </dt>
                <dd className="mt-1 font-medium text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/** Invites partnership and enterprise conversations; the form lives on the Contact page. */
function ContactSection() {
  return (
    <section
      id="contact"
      className="page-container mt-16 scroll-mt-24 sm:mt-20"
      aria-labelledby="about-contact"
    >
      <div className="flex flex-col items-start gap-6 rounded-3xl bg-t-deep p-6 text-white sm:p-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-t-money">
            Partnerships
          </p>
          <h2 id="about-contact" className="mt-3 font-display text-2xl font-bold sm:text-3xl">
            Work with ANKUARU
          </h2>
          <p className="mt-3 text-base leading-7 text-white/80">
            Whether you represent an exporter, a buyer, a cooperative or an institution, our team
            can help with onboarding, verification, tenders and partnership opportunities.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/contact"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-t-money px-6 font-semibold text-t-deep transition hover:brightness-110"
          >
            <Mail className="h-4 w-4" aria-hidden />
            Contact our team
          </Link>
          <Link
            to="/explore/offers"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/50 px-6 font-semibold text-white transition hover:bg-white/10"
          >
            Browse listings
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
