import { cn } from "@/shared/lib/utils";

/**
 * A diagonal ribbon across the top-left corner of a listing photo, for listings
 * posted in the last 48 hours. Place it inside a `relative overflow-hidden` box.
 */
export function NewRibbon({ label = "New", className }: { label?: string; className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute left-0 top-0 z-[5] h-28 w-28 overflow-hidden",
        className,
      )}
    >
      <span className="absolute left-[-46px] top-[22px] flex w-[170px] -rotate-45 items-center justify-center gap-1.5 overflow-hidden border-y-2 border-white bg-gradient-to-r from-t-cta via-orange-400 to-t-cta py-1 text-xs font-extrabold uppercase tracking-[0.2em] text-white shadow-[0_6px_14px_rgba(0,0,0,0.35)]">
        <span aria-hidden className="ank-new-dot relative h-1.5 w-1.5 rounded-full bg-white" />
        <span className="relative">{label}</span>
        <span
          aria-hidden
          className="ank-ribbon-shine absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent"
        />
      </span>
    </div>
  );
}
