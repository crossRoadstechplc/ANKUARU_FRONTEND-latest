/** Button styles shared by the workspace pages. */
export const wsButton = {
  primary:
    "inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-t-primary px-3.5 text-sm font-medium text-white shadow-sm transition hover:brightness-110 disabled:opacity-50",
  default:
    "inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-t-border bg-t-surface px-3.5 text-sm text-t-ink shadow-sm transition hover:border-t-primary hover:text-t-primary disabled:opacity-50",
  link: "inline-flex items-center gap-1 text-sm text-t-primary hover:underline",
};

/** Inputs and selects shared by the workspace filter bars. */
export const wsInput =
  "h-8 rounded-md border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none transition placeholder:text-t-muted hover:border-t-primary/60 focus:border-t-primary focus:ring-2 focus:ring-t-primary/15";
