import { Link } from "@tanstack/react-router";

import { cn } from "@/shared/lib/utils";

/**
 * The "ankuaru" wordmark with its amber underline, without a link, for places
 * that wrap it themselves (e.g. the admin sidebar).
 */
export function BrandWordmark({
  onDark = false,
  className,
}: {
  onDark?: boolean;
  /** Sets the size, e.g. "text-[22px]". */
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative pb-1 font-sans font-extrabold leading-none tracking-[-0.055em]",
        onDark ? "text-white" : "text-t-primary",
        className,
      )}
    >
      ankuaru
      <span aria-hidden className="absolute bottom-0 right-0.5 h-[3px] w-7 rounded-full bg-t-cta" />
    </span>
  );
}

/** The farmer emblem alone (cropped from the full logo); the name is set beside it as text. */
const MARK_SRC = "/brand/ankuaru-mark.png";
const MARK_WIDTH = 179;
const MARK_HEIGHT = 163;

/*
 * Every part of the logo is sized in em from one font size (the name's), so the
 * emblem and the text always keep the same proportions.
 */

/** The emblem image: 2.3em tall, about the height of the two lines of text beside it. */
function Emblem() {
  return (
    <img
      src={MARK_SRC}
      alt=""
      width={MARK_WIDTH}
      height={MARK_HEIGHT}
      draggable={false}
      className="h-[2.3em] w-auto shrink-0 select-none"
    />
  );
}

/**
 * The emblem, then the name. Inside a section (its own site) the name is two
 * lines: a small spaced-out "ANKUARU" that says whose site it is, over the
 * section's name ("Marketplace"). On the main site it is "ANKUARU" alone.
 * `className` sets the font size, and so the size of the whole logo.
 */
function Lockup({
  onDark,
  title,
  className,
}: {
  onDark: boolean;
  /** The section's name; leave out for the main site. */
  title?: string | undefined;
  className?: string | undefined;
}) {
  const shadow = onDark ? "[text-shadow:0_1px_10px_rgba(0,0,0,0.35)]" : "";
  return (
    <span className={cn("inline-flex items-center gap-[0.45em]", className)}>
      <Emblem />
      {title ? (
        <span className="flex min-w-0 flex-col items-start gap-[0.28em]">
          <span
            className={cn(
              "whitespace-nowrap text-[0.6em] font-bold uppercase leading-none tracking-[0.2em]",
              onDark ? "text-white/90" : "text-t-primary",
              shadow,
            )}
          >
            ANKUARU
          </span>
          <span
            className={cn(
              "whitespace-nowrap font-display font-extrabold leading-none tracking-[-0.015em]",
              onDark ? "text-white" : "brand-name",
              shadow,
            )}
          >
            {title}
          </span>
        </span>
      ) : (
        <span
          className={cn(
            "whitespace-nowrap font-display font-extrabold uppercase leading-none tracking-[0.02em]",
            onDark ? "text-white" : "brand-name",
            shadow,
          )}
        >
          ANKUARU
        </span>
      )}
    </span>
  );
}

/** The part of the site a page belongs to, with its own supplied logo. */
export type BrandSection = {
  label: string;
  to: "/explore/offers" | "/events" | "/tenders" | "/resources";
};

const SECTION_LOGOS = {
  "/explore/offers": {
    src: "/brand/ankuaru-marketplace-lockup.png",
    width: 889,
    nameColor: "text-[#a55b00]",
  },
  "/events": {
    src: "/brand/ankuaru-events-lockup.png",
    width: 744,
    nameColor: "text-[#cf3c00]",
  },
  "/tenders": {
    src: "/brand/ankuaru-tenders-lockup.png",
    width: 826,
    nameColor: "text-[#008139]",
  },
  "/resources": {
    src: "/brand/ankuaru-resources-lockup.png",
    width: 896,
    nameColor: "text-[#1a73b7]",
  },
} satisfies Record<BrandSection["to"], { src: string; width: number; nameColor: string }>;

/**
 * The main logo links home; section lockups link to their section. In the header,
 * live text keeps the small ANKUARU name readable at navigation sizes.
 * `large` is the landing-page / marketplace size; `nav` enlarges the header logo.
 * `onDark` shows the main logo's text in white over dark backgrounds.
 */
export function BrandLogo({
  onDark = false,
  large = false,
  nav = false,
  section,
}: { onDark?: boolean; large?: boolean; nav?: boolean; section?: BrandSection | null } = {}) {
  // The font size sets the whole logo: the emblem is 2.3× it.
  const size = nav
    ? large
      ? "text-[20px] sm:text-[23px]" // emblem 46 / 53px
      : "text-[18px] sm:text-[20px]" // emblem 41 / 46px
    : large
      ? "text-[18px] sm:text-[20px]" // emblem 41 / 46px
      : "text-[16px] sm:text-[18px]"; // emblem 37 / 41px
  const label = section ? `ANKUARU ${section.label} home` : "ANKUARU home";
  const sectionLogo = section ? SECTION_LOGOS[section.to] : null;
  return (
    <Link
      to={section?.to ?? "/"}
      aria-label={label}
      title={label}
      className="ank-btn inline-flex w-fit shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
    >
      {sectionLogo && section && nav ? (
        <span className={cn("inline-flex items-center gap-[0.45em]", size)}>
          <Emblem />
          <span className="flex flex-col items-end gap-0.5">
            <span
              className={cn(
                "whitespace-nowrap font-display font-extrabold leading-none tracking-[-0.015em]",
                onDark ? "text-white" : "text-[#12432e]",
              )}
            >
              {section.label}
            </span>
            <span
              className={cn(
                "whitespace-nowrap text-[8px] font-semibold leading-none tracking-[0.16em] sm:text-[9px]",
                onDark ? "text-white" : sectionLogo.nameColor,
              )}
            >
              ANKUARU
            </span>
          </span>
        </span>
      ) : sectionLogo ? (
        <span className={cn("inline-flex", size)}>
          <img
            src={sectionLogo.src}
            alt=""
            width={sectionLogo.width}
            height={256}
            draggable={false}
            className="h-[2.3em] w-auto shrink-0 select-none object-contain"
          />
        </span>
      ) : (
        <Lockup onDark={onDark} className={size} />
      )}
    </Link>
  );
}

/**
 * The logo without a link, for places that wrap it themselves (the admin and
 * trader sidebars). With a `title` it follows the section lockups: the emblem,
 * the area's name ("Trader") in deep green, and a small spaced-out ANKUARU
 * under it, right-aligned, in the area's `accent` colour. `withName={false}`
 * shows the emblem alone (a collapsed sidebar). `className` sets the size as a
 * font size, e.g. "text-[17px]".
 */
export function BrandMark({
  onDark = false,
  withName = true,
  title,
  accent = "text-[#008139]",
  className = "text-[16px]",
  titleClassName,
}: {
  onDark?: boolean;
  withName?: boolean;
  title?: string;
  /** The colour of the small ANKUARU under the title, e.g. "text-[#a55b00]". */
  accent?: string;
  className?: string;
  /** Sizes the title alone, e.g. "text-[15px]" for a long one, leaving the emblem as it is. */
  titleClassName?: string;
}) {
  if (!withName) {
    return (
      <span role="img" aria-label="ANKUARU" className={cn("inline-flex", className)}>
        <Emblem />
      </span>
    );
  }
  if (!title) {
    return (
      <span role="img" aria-label="ANKUARU" className="inline-flex min-w-0">
        <Lockup onDark={onDark} className={className} />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={`ANKUARU ${title}`}
      className={cn("inline-flex min-w-0 items-center gap-[0.45em]", className)}
    >
      <Emblem />
      <span className="flex flex-col items-end gap-0.5">
        <span
          className={cn(
            "whitespace-nowrap font-display font-extrabold leading-none tracking-[-0.015em]",
            onDark ? "text-white" : "text-[#12432e]",
            titleClassName,
          )}
        >
          {title}
        </span>
        <span
          className={cn(
            "whitespace-nowrap text-[9px] font-semibold leading-none tracking-[0.16em]",
            onDark ? "text-white/80" : accent,
          )}
        >
          ANKUARU
        </span>
      </span>
    </span>
  );
}
