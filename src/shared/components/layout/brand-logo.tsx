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

/** `onDark` renders the wordmark in white for dark hero backgrounds; `large` is the landing-page size. */
export function BrandLogo({
  onDark = false,
  large = false,
}: { onDark?: boolean; large?: boolean } = {}) {
  return (
    <Link
      to="/"
      aria-label="ANKUARU home"
      title="ANKUARU home"
      className={cn(
        "ank-btn inline-flex w-fit shrink-0 items-center rounded-lg px-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
        large ? "min-h-10" : "min-h-9",
      )}
    >
      <BrandWordmark
        onDark={onDark}
        className={large ? "text-[26px] sm:text-[28px]" : "text-[24px] sm:text-[26px]"}
      />
    </Link>
  );
}
