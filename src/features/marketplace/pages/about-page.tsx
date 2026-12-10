import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  FileText,
  Handshake,
  LineChart,
  Mail,
  MapPin,
  Newspaper,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Store,
  type LucideIcon,
} from "lucide-react";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { CONTACT } from "@/shared/data/contact";
import { mapsEmbedUrl, mapsSearchUrl } from "@/shared/lib/maps";

const OFFERINGS: { icon: LucideIcon; title: string; text: string; to: string }[] = [
  {
    icon: Store,
    title: "Marketplace",
    text: "Sell offers and buy requests for coffee, sesame, pulses, spices and grains, by grade, origin and volume.",
    to: "/explore/offers",
  },
  {
    icon: Newspaper,
    title: "Insights",
    text: "Market news, export notes and analysis to help you price and plan your trade.",
    to: "/news",
  },
  {
    icon: FileText,
    title: "Tenders",
    text: "Open procurement calls from buyers and institutions, with deadlines and how to apply.",
    to: "/tenders",
  },
  {
    icon: CalendarDays,
    title: "Events",
    text: "Trade fairs, cuppings and forums across the sector, with dates, venues and maps.",
    to: "/events",
  },
  {
    icon: LineChart,
    title: "Forex rates",
    text: "Each bank's daily USD/ETB buying and selling rates, with their history.",
    to: "/forex",
  },
];

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Search,
    title: "Find",
    text: "Browse listings or post what you want to buy or sell. Posting is free.",
  },
  {
    icon: Handshake,
    title: "Connect",
    text: "Send an inquiry and talk terms directly with the trader.",
  },
  {
    icon: ShieldCheck,
    title: "Trade with confidence",
    text: "Verified traders are marked, so you know who you are dealing with.",
  },
];

/** Who ANKUARU is, what it offers and how to reach the team. */
export function AboutPage() {
  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <section className="page-container pt-6 sm:pt-8">
          <div className="overflow-hidden rounded-3xl bg-t-deep px-6 py-10 text-white sm:px-10 sm:py-14">
            <p className="text-sm font-semibold uppercase tracking-wider text-t-money">About us</p>
            <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              Connecting markets. Growing opportunities.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              ANKUARU brings buyers and sellers of Ethiopian agricultural commodities together in
              one trusted place: listings, market insight, tenders, events and exchange rates, all
              in one marketplace.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/explore/offers"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-t-money px-6 font-semibold text-t-deep transition hover:brightness-110"
              >
                Explore the market
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a
                href="#contact"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/60 px-6 font-semibold text-white transition hover:bg-white/10"
              >
                <Mail className="h-4 w-4" aria-hidden />
                Contact us
              </a>
            </div>
          </div>
        </section>

        <section className="page-container mt-14" aria-labelledby="about-mission">
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h2
                id="about-mission"
                className="font-display text-2xl font-bold text-t-ink sm:text-3xl"
              >
                Our mission
              </h2>
              <p className="mt-4 text-base leading-8 text-t-ink/85">
                Ethiopian farmers, cooperatives, exporters and buyers deserve a market that is open,
                transparent and easy to reach. We make it simple to find the right partner, see what
                the market is doing and act on it, whether you trade a single lot or supply buyers
                year round.
              </p>
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-t-ink sm:text-3xl">
                How it works
              </h2>
              <ol className="mt-4 space-y-4">
                {STEPS.map(({ icon: Icon, title, text }, index) => (
                  <li key={title} className="flex gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold text-t-ink">
                        {index + 1}. {title}
                      </p>
                      <p className="text-sm leading-6 text-t-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="page-container mt-14" aria-labelledby="about-offer">
          <h2 id="about-offer" className="font-display text-2xl font-bold text-t-ink sm:text-3xl">
            What you'll find here
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {OFFERINGS.map(({ icon: Icon, title, text, to }) => (
              <li key={title}>
                <Link
                  to={to as "/"}
                  className="group flex h-full flex-col rounded-2xl border border-t-border bg-t-surface p-5 transition hover:border-t-primary/50 hover:shadow-md"
                >
                  <Icon className="h-6 w-6 text-t-primary" aria-hidden />
                  <h3 className="mt-3 font-display text-lg font-semibold text-t-ink group-hover:text-t-primary">
                    {title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-t-muted">{text}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-t-primary">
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

        <ContactSection />
      </main>
    </MarketplaceShell>
  );
}

function ContactSection() {
  const channels: { icon: LucideIcon; label: string; value: string; href?: string }[] = [
    CONTACT.email && {
      icon: Mail,
      label: "Email",
      value: CONTACT.email,
      href: `mailto:${CONTACT.email}`,
    },
    CONTACT.phone && {
      icon: Phone,
      label: "Phone",
      value: CONTACT.phone,
      href: `tel:${CONTACT.phone.replace(/[^\d+]/g, "")}`,
    },
    CONTACT.telegram && {
      icon: Send,
      label: "Telegram",
      value: CONTACT.telegram,
      href: CONTACT.telegram.startsWith("http")
        ? CONTACT.telegram
        : `https://t.me/${CONTACT.telegram.replace(/^@/, "")}`,
    },
    CONTACT.address && {
      icon: MapPin,
      label: "Office",
      value: CONTACT.address,
      href: CONTACT.mapUrl || mapsSearchUrl(CONTACT.address),
    },
    CONTACT.hours && { icon: Clock, label: "Hours", value: CONTACT.hours },
  ].filter((channel): channel is Exclude<typeof channel, "" | false> => Boolean(channel));
  const officeMap = CONTACT.address ? mapsEmbedUrl(CONTACT.mapUrl || CONTACT.address) : null;

  return (
    <section
      id="contact"
      className="page-container mt-14 scroll-mt-24"
      aria-labelledby="about-contact"
    >
      <div className="grid gap-6 rounded-3xl border border-t-border bg-t-surface p-6 sm:p-10 lg:grid-cols-2">
        <div>
          <h2 id="about-contact" className="font-display text-2xl font-bold text-t-ink sm:text-3xl">
            Contact us
          </h2>
          <p className="mt-3 text-base leading-7 text-t-muted">
            Questions about buying, selling, verification or partnerships? We are happy to help.
          </p>
          {channels.length > 0 ? (
            <ul className="mt-6 space-y-4">
              {channels.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-t-ink">{label}</p>
                    {href ? (
                      <a
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="break-words text-sm text-t-primary hover:underline"
                      >
                        {value}
                      </a>
                    ) : (
                      <p className="break-words text-sm text-t-muted">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-t-muted">
              Our contact details will be listed here soon.
            </p>
          )}
          <button
            type="button"
            onClick={() => openPostListing()}
            className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-t-primary px-5 text-sm font-semibold text-white transition hover:brightness-110"
          >
            Post a listing
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {officeMap ? (
          <iframe
            title={`Map: ${CONTACT.address}`}
            src={officeMap}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-72 w-full rounded-2xl border border-t-border lg:h-full lg:min-h-80"
          />
        ) : (
          <div className="grid place-items-center rounded-2xl bg-t-soft/60 p-10 text-center">
            <Handshake className="h-14 w-14 text-t-primary" strokeWidth={1.5} aria-hidden />
            <p className="mt-3 max-w-xs font-display text-lg font-semibold text-t-ink">
              Built for Ethiopia's commodity traders
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
