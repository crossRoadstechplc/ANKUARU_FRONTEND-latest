import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BrandLogo } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

const linkClass = "text-xs text-white/80 transition-colors hover:text-white";

/**
 * Store and social links. Replace "#" with the real URLs once the apps and
 * accounts are live; links left as "#" are still shown so the layout is visible.
 */
const APP_LINKS = {
  appStore: "#",
  googlePlay: "#",
};

const SOCIAL_LINKS: { label: string; href: string; icon: ReactNode }[] = [
  {
    label: "Telegram",
    href: "#",
    icon: (
      <path d="M21.94 4.3a1.2 1.2 0 0 0-1.62-1.3L2.84 9.74c-1.06.41-1.04 1.92.03 2.3l4.3 1.53 1.66 5.33c.22.7 1.1.91 1.62.39l2.44-2.43 4.37 3.21c.64.47 1.56.11 1.71-.67L21.94 4.3ZM9.6 13.9l8.2-6.36-6.54 7.36-.27 2.82-1.4-3.82Z" />
    ),
  },
  {
    label: "Facebook",
    href: "#",
    icon: (
      <path d="M13.5 21v-7.5h2.53l.38-2.94H13.5V8.69c0-.85.24-1.43 1.45-1.43h1.55V4.63A20.6 20.6 0 0 0 14.24 4.5c-2.23 0-3.76 1.36-3.76 3.87v2.19H7.95v2.94h2.53V21h3.02Z" />
    ),
  },
  {
    label: "X",
    href: "#",
    icon: (
      <path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.34l4.37 5.78L17.75 3Zm-1.08 16.2h1.7L7.4 4.72H5.57L16.67 19.2Z" />
    ),
  },
  {
    label: "LinkedIn",
    href: "#",
    icon: (
      <path d="M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.4c0-3.1-1.66-4.54-3.87-4.54a3.34 3.34 0 0 0-3.03 1.67V8.5h-3.37c.04.95 0 11.5 0 11.5h3.37v-6.42c0-.34.03-.69.13-.93.27-.69.9-1.4 1.94-1.4 1.37 0 1.92 1.05 1.92 2.58V20h3.38l-.47-6.6Z" />
    ),
  },
  {
    label: "Instagram",
    href: "#",
    icon: (
      <path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 7.75a3.05 3.05 0 1 1 0-6.1 3.05 3.05 0 0 1 0 6.1Zm4.9-8.95a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM21.95 8.1c-.07-1.5-.41-2.83-1.51-3.92-1.1-1.1-2.43-1.44-3.92-1.52C14.98 2.57 9.02 2.57 7.48 2.66 6 2.73 4.67 3.07 3.57 4.17 2.47 5.26 2.13 6.6 2.06 8.1c-.09 1.54-.09 6.26 0 7.8.07 1.5.41 2.83 1.51 3.92 1.1 1.1 2.43 1.44 3.92 1.52 1.54.09 6.5.09 8.04 0 1.5-.07 2.83-.41 3.92-1.52 1.1-1.09 1.44-2.42 1.52-3.92.09-1.54.09-6.25 0-7.8Zm-2.04 9.47a3.1 3.1 0 0 1-1.75 1.75c-1.21.48-4.08.37-5.42.37s-4.21.1-5.42-.37a3.1 3.1 0 0 1-1.75-1.75C5.1 16.36 5.21 13.5 5.21 12s-.1-4.36.37-5.57A3.1 3.1 0 0 1 7.33 4.68c1.21-.48 4.08-.37 5.42-.37s4.21-.1 5.42.37a3.1 3.1 0 0 1 1.75 1.75c.48 1.21.37 4.07.37 5.57s.11 4.36-.37 5.57Z" />
    ),
  },
  {
    label: "YouTube",
    href: "#",
    icon: (
      <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2C2 8.76 2 12 2 12s0 3.24.42 4.81a2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77C22 15.24 22 12 22 12s0-3.24-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
    ),
  },
];

export function SiteFooter({ containerClassName }: { containerClassName?: string } = {}) {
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
          <Link to="/about" hash="contact" className={linkClass}>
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
