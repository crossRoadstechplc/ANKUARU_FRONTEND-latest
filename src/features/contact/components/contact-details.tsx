import { CheckCircle2, Clock, Mail, MapPin, Phone, Send, type LucideIcon } from "lucide-react";

import { CONTACT } from "@/shared/data/contact";
import { mapsEmbedUrl, mapsSearchUrl } from "@/shared/lib/maps";

type Channel = { icon: LucideIcon; label: string; value: string; href?: string };

/** Email, phone, Telegram, office and hours from `CONTACT`; empty values are left out. */
function contactChannels(): Channel[] {
  const channels: (Channel | "" | false)[] = [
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
  ];
  return channels.filter((channel): channel is Channel => Boolean(channel));
}

const EXPECTATIONS = [
  "A response within one working day",
  "Your enquiry routed to the right specialist",
  "Your details used only to respond to you",
];

/** The other ways to reach the team, beside the form, with what to expect and the office map. */
export function ContactDetails() {
  const channels = contactChannels();
  const officeMap = CONTACT.address ? mapsEmbedUrl(CONTACT.mapUrl || CONTACT.address) : null;

  return (
    <aside className="space-y-6" aria-labelledby="contact-details-title">
      <div className="rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8">
        <h2 id="contact-details-title" className="font-display text-xl font-bold text-t-ink">
          Direct contact
        </h2>
        {channels.length > 0 ? (
          <ul className="mt-5 space-y-4">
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
          <p className="mt-3 text-sm leading-6 text-t-muted">
            The enquiry form is the fastest way to reach us: every message goes straight to our
            team's inbox.
          </p>
        )}
      </div>
      <div className="rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-t-ink">What to expect</h2>
        <ul className="mt-5 space-y-3">
          {EXPECTATIONS.map((text) => (
            <li key={text} className="flex items-start gap-3 text-sm leading-6 text-t-ink/85">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-t-primary" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </div>
      {officeMap && (
        <iframe
          title={`Map: ${CONTACT.address}`}
          src={officeMap}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-72 w-full rounded-3xl border border-t-border"
        />
      )}
    </aside>
  );
}
