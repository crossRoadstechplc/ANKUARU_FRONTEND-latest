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
import type { MessageKey } from "@/shared/i18n/use-language";
import { useLanguage } from "@/shared/i18n/use-language";

/** A card's icon, and its title and text as message keys. */
type Item = { icon: LucideIcon; title: MessageKey; text: MessageKey };

const AT_A_GLANCE: { label: MessageKey; value: MessageKey }[] = [
  { label: "about.glance.commodities", value: "about.glance.commoditiesValue" },
  { label: "about.glance.markets", value: "about.glance.marketsValue" },
  { label: "about.glance.counterparties", value: "about.glance.counterpartiesValue" },
  { label: "about.glance.access", value: "about.glance.accessValue" },
];

const SEGMENTS: Item[] = [
  {
    icon: Sprout,
    title: "about.seg.exporters",
    text: "about.seg.exportersText",
  },
  {
    icon: Globe2,
    title: "about.seg.importers",
    text: "about.seg.importersText",
  },
  {
    icon: Building2,
    title: "about.seg.coops",
    text: "about.seg.coopsText",
  },
  {
    icon: Landmark,
    title: "about.seg.institutions",
    text: "about.seg.institutionsText",
  },
];

const PLATFORM: (Item & { to: string })[] = [
  {
    icon: Store,
    title: "nav.market",
    text: "about.platform.marketText",
    to: "/explore/offers",
  },
  {
    icon: Newspaper,
    title: "footer.insights",
    text: "about.platform.insightsText",
    to: "/news",
  },
  {
    icon: FileText,
    title: "nav.tenders",
    text: "about.platform.tendersText",
    to: "/tenders",
  },
  {
    icon: CalendarDays,
    title: "nav.events",
    text: "about.platform.eventsText",
    to: "/events",
  },
  {
    icon: LineChart,
    title: "nav.forex",
    text: "about.platform.forexText",
    to: "/forex",
  },
];

const TRUST: Item[] = [
  {
    icon: BadgeCheck,
    title: "about.trust.verified",
    text: "about.trust.verifiedText",
  },
  {
    icon: MessagesSquare,
    title: "about.trust.direct",
    text: "about.trust.directText",
  },
  {
    icon: Scale,
    title: "about.trust.moderated",
    text: "about.trust.moderatedText",
  },
  {
    icon: Lock,
    title: "about.trust.security",
    text: "about.trust.securityText",
  },
];

const STEPS: Item[] = [
  {
    icon: Search,
    title: "about.step.discover",
    text: "about.step.discoverText",
  },
  {
    icon: Handshake,
    title: "about.step.engage",
    text: "about.step.engageText",
  },
  {
    icon: BadgeCheck,
    title: "about.step.transact",
    text: "about.step.transactText",
  },
];

/** Who ANKUARU is, who it serves, what it offers and how to reach the team. */
export function AboutPage() {
  const { t } = useLanguage();
  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <Hero />

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-mission">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Eyebrow>{t("about.purpose")}</Eyebrow>
              <h2 id="about-mission" className={HEADING}>
                {t("about.purposeTitle")}
              </h2>
            </div>
            <div className="space-y-6 lg:col-span-7">
              <div className="border-l-2 border-t-primary pl-5">
                <h3 className="font-semibold text-t-ink">{t("about.mission")}</h3>
                <p className="mt-2 text-base leading-8 text-t-ink/85">
                  {t("about.missionText")}
                </p>
              </div>
              <div className="border-l-2 border-t-money pl-5">
                <h3 className="font-semibold text-t-ink">{t("about.vision")}</h3>
                <p className="mt-2 text-base leading-8 text-t-ink/85">
                  {t("about.visionText")}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-segments">
          <SectionIntro
            id="about-segments"
            eyebrow={t("about.whoWeServe")}
            title={t("about.whoWeServeTitle")}
          />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SEGMENTS.map((item) => (
              <li key={item.title} className={CARD}>
                <IconBadge icon={item.icon} />
                <h3 className="mt-4 font-display text-lg font-semibold text-t-ink">{t(item.title)}</h3>
                <p className="mt-2 text-sm leading-6 text-t-muted">{t(item.text)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-platform">
          <SectionIntro
            id="about-platform"
            eyebrow={t("about.platform")}
            title={t("about.platformTitle")}
            text={t("about.platformText")}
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
                    {t(title)}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-t-muted">{t(text)}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-t-primary">
                    {t("common.learnMore")}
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
              eyebrow={t("about.trust")}
              title={t("about.trustTitle")}
              text={t("about.trustText")}
            />
            <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {TRUST.map((item) => (
                <li key={item.title} className="flex gap-4">
                  <IconBadge icon={item.icon} />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-t-ink">{t(item.title)}</h3>
                    <p className="mt-1 text-sm leading-6 text-t-muted">{t(item.text)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="page-container mt-16 sm:mt-20" aria-labelledby="about-how">
          <SectionIntro id="about-how" eyebrow={t("about.how")} title={t("about.howTitle")} />
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((item, index) => (
              <li key={item.title} className={CARD}>
                <div className="flex items-center justify-between">
                  <IconBadge icon={item.icon} />
                  <span className="font-display text-sm font-semibold tabular-nums text-t-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-t-ink">{t(item.title)}</h3>
                <p className="mt-2 text-sm leading-6 text-t-muted">{t(item.text)}</p>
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
  const { t } = useLanguage();
  return (
    <section className="page-container pt-6 sm:pt-8">
      <div className="overflow-hidden rounded-3xl bg-t-deep px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-t-money">
              {t("about.kicker")}
            </p>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              {t("about.title")}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              {t("about.intro")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/explore/offers"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-t-money px-6 font-semibold text-t-deep transition hover:brightness-110"
              >
                {t("about.exploreMarket")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/50 px-6 font-semibold text-white transition hover:bg-white/10"
              >
                <Mail className="h-4 w-4" aria-hidden />
                {t("about.talkToTeam")}
              </Link>
            </div>
          </div>
          <dl className="divide-y divide-white/15 rounded-2xl border border-white/15 bg-white/5 lg:col-span-5">
            {AT_A_GLANCE.map(({ label, value }) => (
              <div key={label} className="px-5 py-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-white/60">
                  {t(label)}
                </dt>
                <dd className="mt-1 font-medium text-white">{t(value)}</dd>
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
  const { t } = useLanguage();
  return (
    <section
      id="contact"
      className="page-container mt-16 scroll-mt-24 sm:mt-20"
      aria-labelledby="about-contact"
    >
      <div className="flex flex-col items-start gap-6 rounded-3xl bg-t-deep p-6 text-white sm:p-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-t-money">
            {t("contact.topic.partnership")}
          </p>
          <h2 id="about-contact" className="mt-3 font-display text-2xl font-bold sm:text-3xl">
            {t("about.workWith")}
          </h2>
          <p className="mt-3 text-base leading-7 text-white/80">
            {t("about.workWithText")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/contact"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-t-money px-6 font-semibold text-t-deep transition hover:brightness-110"
          >
            <Mail className="h-4 w-4" aria-hidden />
            {t("about.contactTeam")}
          </Link>
          <Link
            to="/explore/offers"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/50 px-6 font-semibold text-white transition hover:bg-white/10"
          >
            {t("about.browseListings")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
