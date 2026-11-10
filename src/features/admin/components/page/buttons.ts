/**
 * Shared admin button styles: a solid button for the main action, ghost
 * buttons for everything else.
 */
const base =
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary disabled:pointer-events-none disabled:opacity-50";

/** The main action, e.g. Approve. */
export const btnPrimary = `${base} h-8 bg-t-primary px-3 text-[var(--t-on-primary)] hover:bg-t-primary/90`;

/** A secondary action: plain text with a background on hover. */
export const btnGhost = `${base} h-8 px-2.5 text-t-muted hover:bg-t-bg hover:text-t-ink`;

/** A secondary destructive action, e.g. Reject. */
export const btnGhostDanger = `${base} h-8 px-2.5 text-t-muted hover:bg-red-500/10 hover:text-red-600`;

/** An icon-only ghost button. */
export const btnIcon = `${base} h-8 w-8 text-t-muted hover:bg-t-bg hover:text-t-ink`;
