import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";

/**
 * Site-wide reminder that listings, traders and news are samples, not live trades.
 * Floats in a corner so it never collides with the pages' fixed headers.
 */
export function SampleDataNotice() {
  if (!DEMO_DATA_ENABLED) return null;
  return (
    // <div
    //   role="note"
    //   className="pointer-events-none fixed bottom-20 right-3 z-50 flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-950 shadow-lg ring-1 ring-amber-300 md:bottom-4 md:left-4 md:right-auto md:gap-2 md:px-3.5 md:py-2 md:text-sm"
    // >
    //   {/* <FlaskConical className="h-4 w-4 shrink-0" aria-hidden /> */}
    //   {/* Sample data<span className="hidden md:inline"> — not real trades</span> */}
    // </div>
    <></>
  );
}
