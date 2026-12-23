import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BrandLogo } from "@/shared/components/layout/brand-logo";
import { CONTACT } from "@/shared/data/contact";
import { SOCIAL_NETWORKS } from "@/shared/data/social-networks";
import { openConsentSettings, useConsentPrompt } from "@/shared/lib/consent-prompt";
import { cn } from "@/shared/lib/utils";

const linkClass = "text-xs text-white/80 transition-colors hover:text-white";

/**
 * Store links. Replace "#" with the real URLs once the apps are live; links
 * left as "#" are still shown so the layout is visible. Social profiles are in
 * `CONTACT.social` (shared/data/contact.ts).
 */
const APP_LINKS = {
  appStore: "#",
  googlePlay: "#",
};

/** Social links from `CONTACT.social`; networks without a profile yet still show, as "#". */
const SOCIAL_LINKS = SOCIAL_NETWORKS.filter((network) => network.key !== "tiktok").map(
  (network) => ({ ...network, href: CONTACT.social[network.key] || "#" }),
);

export function SiteFooter({ containerClassName }: { containerClassName?: string } = {}) {
  // Shown once the browser knows analytics runs on this site (never on the server).
  const consentAvailable = useConsentPrompt((state) => state.available);
  return (
    <footer className="border-t border-white/10 bg-t-deep text-white [--t-primary:#ffffff]">
      <div
        className={cn(
          // Phones: the two link columns side by side; wider screens: four columns.
          "page-container grid grid-cols-2 gap-x-6 gap-y-7 py-8 sm:py-10 md:grid-cols-[1.2fr_.65fr_.8fr_1.25fr]",
          containerClassName,
        )}
      >
        <div className="col-span-2 md:col-span-1">
          <BrandLogo onDark />
          <p className="mt-2 max-w-36 text-xs leading-relaxed text-white/80">
            Connecting markets. Growing opportunities.
          </p>
        </div>
        <FooterColumn title="Marketplace">
          <Link to="/explore/offers" search={{ intent: "sell" }} className={linkClass}>
            Buy
          </Link>
          <Link to="/explore/offers" search={{ intent: "buy" }} className={linkClass}>
            Sell
          </Link>
          <Link to="/explore/offers" search={{ intent: "all" }} className={linkClass}>
            All opportunities
          </Link>
        </FooterColumn>
        <FooterColumn title="Resources">
          <Link to="/news" className={linkClass}>
            Market insights
          </Link>
          <Link to="/tenders" className={linkClass}>
            Tenders
          </Link>
          <Link to="/events" className={linkClass}>
            Events
          </Link>
          <Link to="/about" className={linkClass}>
            About us
          </Link>
          <Link to="/contact" className={linkClass}>
            Contact us
          </Link>
        </FooterColumn>
        <div className="col-span-2 md:col-span-1">
          <h2 className="text-xs font-bold text-white">Get market updates</h2>
          <p className="mt-2 text-xs leading-relaxed text-white/80">
            Subscribe to receive the latest opportunities, price trends and insights.
          </p>
          <form className="mt-3 flex gap-2" onSubmit={(event) => event.preventDefault()}>
            <label className="sr-only" htmlFor="market-update-email">
              Email address
            </label>
            <input
              id="market-update-email"
              type="email"
              placeholder="Enter your email"
              className="min-w-0 flex-1 rounded-lg border border-white/25 bg-white px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-white"
            />
            <button
              type="submit"
              className="ank-btn rounded-lg bg-t-cta px-3 text-xs font-bold text-white"
            >
              Subscribe
            </button>
          </form>
          <p className="sr-only">No live transactions</p>
        </div>
      </div>
      <div className="border-t border-white/20">
        <div
          className={cn(
            "page-container flex flex-col items-center gap-4 py-5 md:flex-row md:justify-between",
            containerClassName,
          )}
        >
          <div className="flex flex-wrap justify-center gap-3">
            <StoreBadge
              href={APP_LINKS.appStore}
              small="Download on the"
              big="App Store"
              icon={
                <path d="M16.37 12.79c-.02-2.1 1.72-3.12 1.8-3.17a3.88 3.88 0 0 0-3.05-1.65c-1.3-.13-2.54.77-3.2.77-.66 0-1.68-.75-2.76-.73a4.09 4.09 0 0 0-3.46 2.1c-1.48 2.56-.38 6.35 1.06 8.43.7 1.02 1.54 2.16 2.64 2.12 1.06-.04 1.46-.69 2.74-.69 1.28 0 1.64.69 2.76.67 1.14-.02 1.86-1.04 2.56-2.06a9.16 9.16 0 0 0 1.16-2.38 3.7 3.7 0 0 1-2.25-3.41ZM14.27 6.62a3.7 3.7 0 0 0 .86-2.68 3.78 3.78 0 0 0-2.45 1.27 3.54 3.54 0 0 0-.88 2.58 3.12 3.12 0 0 0 2.47-1.17Z" />
              }
            />
            <StoreBadge
              href={APP_LINKS.googlePlay}
              small="Get it on"
              big="Google Play"
              icon={
                <path d="M3.6 2.3a1.2 1.2 0 0 0-.4.92v17.56c0 .37.15.7.4.92l9.8-9.7-9.8-9.7Zm10.9 10.8 2.6 2.57-11.4 6.5 8.8-9.07Zm0-2.2L5.7 1.83l11.4 6.5-2.6 2.57Zm3.86-1.9 2.98 1.7c.85.48.85 1.72 0 2.2l-2.98 1.7-2.8-2.8 2.8-2.8Z" />
              }
            />
          </div>
          <ul className="flex items-center gap-2" aria-label="ANKUARU on social media">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  aria-label={social.label}
                  title={social.label}
                  target={social.href === "#" ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/10 sm:h-10 sm:w-10 text-white ring-1 ring-white/15 transition-colors hover:bg-white hover:text-t-deep"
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
        <p className="border-t border-white/10 px-4 py-3 text-center text-[11px] text-white/70">
          © {new Date().getFullYear()} ANKUARU. All rights reserved.
          {consentAvailable && (
            <>
              {" · "}
              <button
                type="button"
                onClick={openConsentSettings}
                className="underline underline-offset-2 transition-colors hover:text-white"
              >
                Cookie settings
              </button>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}

function StoreBadge({
  href,
  small,
  big,
  icon,
}: {
  href: string;
  small: string;
  big: string;
  icon: ReactNode;
}) {
  return (
    <a
      href={href}
      target={href === "#" ? undefined : "_blank"}
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-black px-3.5 sm:h-12 sm:px-4 text-white ring-1 ring-white/25 transition-transform hover:-translate-y-0.5"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
        {icon}
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[10px] text-white/80">{small}</span>
        <span className="block text-base font-semibold">{big}</span>
      </span>
    </a>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-xs font-bold text-white">{title}</h2>
      <div className="mt-3 flex flex-col gap-2">{children}</div>
    </div>
  );
}
