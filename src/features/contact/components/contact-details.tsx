import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Handshake,
  LifeBuoy,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { CONTACT, OFFICES, type Department, type Office } from "@/shared/data/contact";
import { SOCIAL_NETWORKS } from "@/shared/data/social-networks";
import { mapsDirectionsUrl, mapsEmbedUrl } from "@/shared/lib/maps";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

/** Where the map points until an office address is filled in. */
const DEFAULT_CITY = "Addis Ababa, Ethiopia";

const SECTION_TITLE = "font-display text-2xl font-bold text-t-ink sm:text-3xl";

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const whatsappHref = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;
const telegramHref = (handle: string) =>
  handle.startsWith("http") ? handle : `https://t.me/${handle.replace(/^@/, "")}`;
const external = (href: string) =>
  href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};

/** The offices to show: those with an address, or the head office (on the city map) until then. */
const officesToShow = (): Office[] =>
  OFFICES.length ? OFFICES : CONTACT.offices.slice(0, 1).map((office) => ({ ...office }));
const officePlace = (office: Office) => office.mapUrl || office.address || DEFAULT_CITY;

/* ------------------------------------------------------------------ hero */

/** The page header: who to talk to, how fast we reply, and one-tap call / email / WhatsApp. */
export function ContactHero() {
  const { t } = useLanguage();
  const actions = [
    CONTACT.phone && { icon: Phone, label: t("contact.callUs"), href: telHref(CONTACT.phone) },
    CONTACT.email && { icon: Mail, label: t("contact.emailUs"), href: `mailto:${CONTACT.email}` },
    CONTACT.whatsapp && {
      icon: MessageCircle,
      label: t("contact.whatsapp"),
      href: whatsappHref(CONTACT.whatsapp),
    },
  ].filter((action): action is { icon: LucideIcon; label: string; href: string } =>
    Boolean(action),
  );

  return (
    <section className="relative overflow-hidden rounded-3xl bg-t-deep px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-14">
      {/* Soft brand glow, purely decorative. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-t-money/20 blur-3xl"
      />
      <div className="relative max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
          {t("nav.contact")}
        </h1>
        {actions.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            {actions.map(({ icon: Icon, label, href }, index) => (
              <a
                key={label}
                href={href}
                {...external(href)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition",
                  index === 0
                    ? "bg-white text-t-deep hover:bg-white/90"
                    : "bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ info panel */

type InfoRow = { icon: LucideIcon; label: string; value: string; href?: string | undefined };

/** Beside the form: every direct channel, the office, hours and social profiles. */
export function ContactInfoPanel() {
  const { t, tx } = useLanguage();
  const SOON = t("contact.comingSoon");
  const office = officesToShow()[0];
  const rows: InfoRow[] = [
    {
      icon: Phone,
      label: t("common.phone"),
      value: CONTACT.phone,
      href: CONTACT.phone ? telHref(CONTACT.phone) : undefined,
    },
    {
      icon: Mail,
      label: t("common.email"),
      value: CONTACT.email,
      href: CONTACT.email ? `mailto:${CONTACT.email}` : undefined,
    },
    {
      icon: MessageCircle,
      label: t("contact.whatsapp"),
      value: CONTACT.whatsapp,
      href: CONTACT.whatsapp ? whatsappHref(CONTACT.whatsapp) : undefined,
    },
    {
      icon: Send,
      label: t("contact.telegram"),
      value: CONTACT.telegram,
      href: CONTACT.telegram ? telegramHref(CONTACT.telegram) : undefined,
    },
    {
      icon: MapPin,
      label: office?.name ? tx(office.name) : t("contact.office"),
      value: office?.address || "",
      href: office?.address ? "#locations" : undefined,
    },
    { icon: Clock, label: t("contact.officeHours"), value: tx(office?.hours || CONTACT.hours) },
  ];
  const socials = SOCIAL_NETWORKS.flatMap((network) => {
    const href = CONTACT.social[network.key].trim();
    return href ? [{ ...network, href }] : [];
  });

  return (
    <div className="flex h-full flex-col rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8">
      <h2 className="font-display text-xl font-bold text-t-ink">{t("contact.info")}</h2>
      <ul className="mt-6 space-y-5">
        {rows.map(({ icon: Icon, label, value, href }) => (
          <li key={label} className="flex items-start gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
              <Icon className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-xs font-medium uppercase tracking-wide text-t-muted">{label}</p>
              {value && href ? (
                <a
                  href={href}
                  {...external(href)}
                  className="break-words text-sm font-semibold text-t-ink hover:text-t-primary hover:underline"
                >
                  {value}
                </a>
              ) : (
                <p
                  className={cn(
                    "break-words text-sm font-semibold",
                    value ? "text-t-ink" : "text-t-muted",
                  )}
                >
                  {value || SOON}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      {socials.length > 0 && (
        <div className="mt-auto pt-8">
          <p className="text-xs font-medium uppercase tracking-wide text-t-muted">
            {t("contact.followUs")}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {socials.map((social) => (
              <li key={social.key}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  title={social.label}
                  className="grid size-10 place-items-center rounded-full border border-t-border text-t-ink transition hover:border-t-primary hover:bg-t-primary hover:text-white"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-[18px] w-[18px]"
                    fill="currentColor"
                    aria-hidden
                  >
                    {social.icon}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ departments */

const DEPARTMENT_ICONS: Record<NonNullable<Department["topic"]>, LucideIcon> = {
  support: LifeBuoy,
  verification: BadgeCheck,
  partnership: Handshake,
  advertising: Megaphone,
  general: Mail,
  feedback: MessageCircle,
};

/** Talk to the right team: each department's contacts, and a message straight to them. */
export function DepartmentContacts() {
  const { t, tx } = useLanguage();
  return (
    <section aria-labelledby="departments-title">
      <h2 id="departments-title" className={SECTION_TITLE}>
        {t("contact.departments")}
      </h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CONTACT.departments.map((department) => {
          const Icon = DEPARTMENT_ICONS[department.topic ?? "general"];
          return (
            <li
              key={department.name}
              className="flex flex-col rounded-2xl border border-t-border bg-t-surface p-6 transition hover:border-t-primary/40 hover:shadow-md"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-t-ink">
                {tx(department.name)}
              </h3>
              {department.about && (
                <p className="mt-1 text-sm text-t-muted">{tx(department.about)}</p>
              )}
              <div className="mt-4 space-y-2 text-sm">
                <ContactLine
                  icon={Mail}
                  value={department.email}
                  href={department.email ? `mailto:${department.email}` : undefined}
                />
                <ContactLine
                  icon={Phone}
                  value={department.phone}
                  href={department.phone ? telHref(department.phone) : undefined}
                />
              </div>
              <Link
                to="/contact"
                search={department.topic ? { topic: department.topic } : {}}
                hash="enquiry-form"
                resetScroll={false}
                className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-t-primary hover:underline"
              >
                {t("contact.sendMessageShort")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ContactLine({
  icon: Icon,
  value,
  href,
}: {
  icon: LucideIcon;
  value: string | undefined;
  href: string | undefined;
}) {
  const { t } = useLanguage();
  return (
    <p className="flex items-center gap-2">
      <Icon className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
      {value && href ? (
        <a href={href} className="break-all text-t-ink hover:text-t-primary hover:underline">
          {value}
        </a>
      ) : (
        <span className="text-t-muted">{t("contact.comingSoon")}</span>
      )}
    </p>
  );
}

/* ------------------------------------------------------------------ locations */

/** Every office on one map: pick an office to move the map, then get directions. */
export function OfficeLocations() {
  const { t, tx } = useLanguage();
  const offices = officesToShow();
  const [selected, setSelected] = useState(0);
  const office = offices[selected] ?? offices[0];
  if (!office) return null;
  const known = Boolean(office.address);
  const map = mapsEmbedUrl(officePlace(office));

  return (
    <section id="locations" aria-labelledby="locations-title" className="scroll-mt-24">
      <h2 id="locations-title" className={SECTION_TITLE}>
        {offices.length > 1 ? t("contact.ourLocations") : t("contact.ourOffice")}
      </h2>
      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-stretch">
        <ul
          className="divide-y divide-t-border overflow-hidden rounded-3xl border border-t-border bg-t-surface lg:w-96 lg:shrink-0"
          aria-label={t("contact.offices")}
        >
          {offices.map((item, index) => {
            const active = index === selected;
            const hours = item.hours || CONTACT.hours;
            const phone = item.phone || (index === 0 ? CONTACT.phone : "");
            return (
              <li key={item.name}>
                <button
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-start gap-3 p-5 text-left transition sm:p-6",
                    active ? "bg-t-soft" : "hover:bg-t-bg",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl",
                      active ? "bg-t-primary text-white" : "bg-t-primary/10 text-t-primary",
                    )}
                  >
                    <MapPin className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 space-y-1 text-sm">
                    <span className="block font-semibold text-t-ink">{tx(item.name)}</span>
                    <span className="block text-t-muted">
                      {item.address || t("contact.addressSoon", { city: DEFAULT_CITY })}
                    </span>
                    {phone && <span className="block text-t-muted">{phone}</span>}
                    {hours && <span className="block text-t-muted">{tx(hours)}</span>}
                  </span>
                </button>
              </li>
            );
          })}
          <li className="p-5 sm:p-6">
            <a
              href={mapsDirectionsUrl(officePlace(office))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-t-primary px-5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <Navigation className="h-4 w-4" aria-hidden />
              {known ? t("contact.directionsTo", { place: tx(office.name) }) : t("contact.openMap")}
            </a>
          </li>
        </ul>
        {map && (
          <iframe
            key={map}
            title={t("contact.mapTitle", { place: office.address || DEFAULT_CITY })}
            src={map}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-80 w-full rounded-3xl border border-t-border lg:h-auto lg:min-h-[26rem] lg:flex-1"
          />
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ company */

/** The registered company details, in one quiet strip at the end of the page. */
export function CompanyFacts() {
  const { t } = useLanguage();
  const SOON = t("contact.comingSoon");
  const { company } = CONTACT;
  const facts: { label: string; value: string; href?: string | undefined }[] = [
    { label: t("contact.registeredName"), value: company.legalName || "ANKUARU" },
    { label: t("contact.registration"), value: company.registration },
    { label: t("contact.poBox"), value: company.poBox },
    {
      label: t("contact.otherLine"),
      value: CONTACT.phoneAlt,
      href: CONTACT.phoneAlt ? telHref(CONTACT.phoneAlt) : undefined,
    },
  ];
  if (company.founded) facts.splice(1, 0, { label: t("contact.founded"), value: company.founded });

  return (
    <section
      aria-label={t("contact.companyDetails")}
      className="rounded-2xl border border-t-border bg-t-bg px-6 py-5"
    >
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
        {facts.map(({ label, value, href }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-medium uppercase tracking-wide text-t-muted">{label}</dt>
            <dd className="mt-1 truncate text-sm font-semibold text-t-ink">
              {value && href ? (
                <a href={href} className="hover:text-t-primary">
                  {value}
                </a>
              ) : (
                value || <span className="font-normal text-t-muted">{SOON}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
