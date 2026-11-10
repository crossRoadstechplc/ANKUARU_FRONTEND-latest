/** Digital marketplace tokens for ANKUARU — fresh light-green market shelf. */
export const ankuaruTheme = {
  colors: {
    /** Shelf — light mint marketplace */
    background: "oklch(0.975 0.02 150)",
    /** Cardstock — listing card */
    surface: "oklch(1 0 0)",
    /** Deep ink with green cast */
    text: "oklch(0.24 0.04 160)",
    /** Muted green-gray */
    mutedText: "oklch(0.49 0.03 160)",
    /** Soft green chrome */
    border: "oklch(0.9 0.035 150)",
    /** Brand green — marketplace identity */
    primary: "oklch(0.5 0.14 152)",
    /** Spark — buy-now energy */
    cta: "oklch(0.65 0.19 45)",
    /** Verified — checkmark green */
    success: "oklch(0.62 0.16 145)",
    /** Highlight — deal accent */
    highlight: "oklch(0.9 0.15 115)",
  },
  metaphors: {
    bg: "Shelf",
    surface: "Cardstock",
    primary: "Brand green",
    cta: "Spark",
    success: "Verified",
    money: "Highlight",
    border: "Fog",
  },
  typography: {
    heading: "Plus Jakarta Sans, sans-serif",
    body: "Plus Jakarta Sans, sans-serif",
  },
} as const;
