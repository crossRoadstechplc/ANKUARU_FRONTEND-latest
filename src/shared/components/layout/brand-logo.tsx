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

/** The ANKUARU logo (farmer emblem with the name), trimmed with a transparent background. */
const LOGO_SRC = "/brand/ankuaru-logo.png";
/** The same logo with light lettering, for dark backgrounds and the dark theme. */
const LOGO_DARK_SRC = "/brand/ankuaru-logo-dark.png";

/**
 * The site logo, linking home. `large` is the landing-page / marketplace size.
 * `onDark` (e.g. over the home hero) and the dark theme use the light-lettering version.
 * `nav` (the site header) shows it 15% larger than elsewhere.
 */
export function BrandLogo({
  onDark = false,
  large = false,
  nav = false,
}: { onDark?: boolean; large?: boolean; nav?: boolean } = {}) {
  const height = nav
    ? large
      ? "h-[46px] sm:h-[55px]" // 15% over h-10 / h-12
      : "h-[41px] sm:h-[46px]" // 15% over h-9 / h-10
    : large
      ? "h-10 sm:h-12"
      : "h-9 sm:h-10";
  const size = cn("w-auto select-none", height);
  return (
    <Link
      to="/"
      aria-label="ANKUARU home"
      title="ANKUARU home"
      className="ank-btn inline-flex w-fit shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
    >
      {onDark ? (
        <img
          src={LOGO_DARK_SRC}
          alt="ANKUARU"
          width={196}
          height={192}
          draggable={false}
          className={size}
        />
      ) : (
        <>
          <img
            src={LOGO_SRC}
            alt="ANKUARU"
            width={196}
            height={192}
            draggable={false}
            className={cn(size, "dark:hidden")}
          />
          <img
            src={LOGO_DARK_SRC}
            alt="ANKUARU"
            width={196}
            height={192}
            draggable={false}
            className={cn(size, "hidden dark:block")}
          />
        </>
      )}
    </Link>
  );
}

/**
 * The logo image alone, without a link, for places that wrap it themselves
 * (the admin and trader sidebars). `onDark` always uses the light-lettering
 * version; otherwise it follows the site theme (`data-marketplace-theme`).
 * Set the height with `className`, e.g. "h-11".
 */
export function BrandMark({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  const size = cn("w-auto select-none", className);
  if (onDark) {
    return (
      <img
        src={LOGO_DARK_SRC}
        alt="ANKUARU"
        width={196}
        height={192}
        draggable={false}
        className={size}
      />
    );
  }
  return (
    <>
      <img
        src={LOGO_SRC}
        alt="ANKUARU"
        width={196}
        height={192}
        draggable={false}
        className={cn(size, "brand-mark-light")}
      />
      <img
        src={LOGO_DARK_SRC}
        alt=""
        width={196}
        height={192}
        draggable={false}
        className={cn(size, "brand-mark-dark")}
      />
    </>
  );
}
