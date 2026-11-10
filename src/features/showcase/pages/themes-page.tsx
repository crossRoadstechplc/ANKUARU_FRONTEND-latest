import { Link } from "@tanstack/react-router";

type Role = "bg" | "surface" | "primary" | "cta" | "success" | "border" | "money";
const swatchBg: Record<Role, string> = {
  bg: "bg-t-bg",
  surface: "bg-t-surface",
  primary: "bg-t-primary",
  cta: "bg-t-cta",
  success: "bg-t-success",
  border: "bg-t-border",
  money: "bg-t-money",
};

const themes: {
  cls: string;
  title: string;
  tagline: string;
  tokens: { name: string; metaphor: string; role: string; key: Role }[];
}[] = [
  {
    cls: "theme-bazaar",
    title: "Bazaar",
    tagline: "Open market — cloth, ink, spice",
    tokens: [
      { name: "Canvas", metaphor: "Stall cloth", role: "Background", key: "bg" },
      { name: "Stall", metaphor: "Vendor booth", role: "Cards", key: "surface" },
      { name: "Indigo ink", metaphor: "Receipt stamp", role: "Primary", key: "primary" },
      { name: "Saffron", metaphor: "Spice highlight", role: "CTA", key: "cta" },
      { name: "Mint leaf", metaphor: "Fresh / verified", role: "Success", key: "success" },
      { name: "Clay", metaphor: "Earthen pottery", role: "Borders", key: "border" },
      { name: "Coin", metaphor: "Brass", role: "Money", key: "money" },
    ],
  },
  {
    cls: "theme-trade",
    title: "Trade",
    tagline: "Commerce platform — ledger & seal",
    tokens: [
      { name: "Ledger", metaphor: "Paper ledger", role: "Background", key: "bg" },
      { name: "Counter", metaphor: "Shop counter", role: "Surfaces", key: "surface" },
      { name: "Seal", metaphor: "Wax seal", role: "Primary", key: "primary" },
      { name: "Pulse", metaphor: "Live deal heat", role: "CTA", key: "cta" },
      { name: "Trust green", metaphor: "Status indicator", role: "Success", key: "success" },
      { name: "Slate", metaphor: "Warehouse steel", role: "Borders", key: "border" },
      { name: "Amber tag", metaphor: "Price tag", role: "Badges", key: "money" },
    ],
  },
  {
    cls: "theme-digital",
    title: "Digital",
    tagline: "Marketplace blue — shelf & spark",
    tokens: [
      { name: "Shelf", metaphor: "Cool shelf light", role: "Background", key: "bg" },
      { name: "Cardstock", metaphor: "Listing card", role: "Cards", key: "surface" },
      { name: "Brand green", metaphor: "Marketplace identity", role: "Primary", key: "primary" },
      { name: "Spark", metaphor: "Buy-now energy", role: "CTA", key: "cta" },
      { name: "Verified", metaphor: "Checkmark", role: "Success", key: "success" },
      { name: "Fog", metaphor: "Soft chrome", role: "Muted", key: "border" },
      { name: "Highlight", metaphor: "Deal yellow", role: "Promos", key: "money" },
    ],
  },
  {
    cls: "theme-merkato",
    title: "Merkato",
    tagline: "Ethiopian market — gebeya, saffron, birr",
    tokens: [
      { name: "Dust road", metaphor: "Warm earth", role: "Background", key: "bg" },
      { name: "Gebeya cloth", metaphor: "Woven stall fabric", role: "Surfaces", key: "surface" },
      { name: "Stamp ink", metaphor: "Trade stamp", role: "Primary", key: "primary" },
      { name: "Saffron deal", metaphor: "Promo spice", role: "CTA", key: "cta" },
      { name: "Green gram", metaphor: "Fresh produce", role: "Success", key: "success" },
      { name: "Dust road soft", metaphor: "Muted warm", role: "Borders", key: "border" },
      { name: "Copper birr", metaphor: "Coin / payment", role: "Money", key: "money" },
    ],
  },
];

export function ThemesPage() {
  return (
    <main className="min-h-screen bg-background font-sans text-foreground">
      <header className="mx-auto max-w-6xl px-6 pt-16 pb-10">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">
          Theme explorations
        </p>
        <h1 className="mt-2 font-display text-5xl font-bold">
          Four marketplaces, named by metaphor
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Same fixed roles — surface → primary → CTA → success → money — re-tinted for each world.
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <Link to="/" className="font-semibold underline">
            See the Digital theme as a full marketplace page →
          </Link>
          <Link to="/trade" className="font-semibold underline">
            See the Trade theme as a full marketplace page →
          </Link>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-10 px-6 pb-20">
        {themes.map((t) => (
          <section
            key={t.cls}
            className={`${t.cls} overflow-hidden rounded-3xl border border-t-border bg-t-bg text-t-ink`}
          >
            <div className="grid gap-8 p-8 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <h2 className="font-display text-4xl font-bold">{t.title}</h2>
                <p className="mt-1 opacity-70">{t.tagline}</p>
                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {t.tokens.map((k) => (
                    <li
                      key={k.name}
                      className="flex items-center gap-3 rounded-xl border border-t-border bg-t-surface p-2"
                    >
                      <span
                        className={`h-10 w-10 shrink-0 rounded-lg border border-t-border ${swatchBg[k.key]}`}
                      />
                      <span className="text-sm leading-tight">
                        <b>{k.name}</b>
                        <br />
                        <span className="opacity-60">
                          {k.metaphor} · {k.role}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-t-border bg-t-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold text-t-primary">{t.title}</span>
                  <span className="rounded-full bg-t-money px-3 py-1 text-xs font-bold text-t-ink">
                    Accent badge
                  </span>
                </div>
                <div className="mt-4 aspect-[16/9] rounded-xl bg-t-bg border border-t-border" />
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 rounded-full bg-t-success" /> Status indicator
                </div>
                <h3 className="mt-1 text-lg font-semibold">Card heading</h3>
                <p className="font-display text-2xl font-bold text-t-money">Highlighted text</p>
                <div className="mt-4 flex gap-2">
                  <button className="flex-1 rounded-xl bg-t-cta px-4 py-2.5 font-bold text-white">
                    Primary action
                  </button>
                  <button className="rounded-xl bg-t-primary px-4 py-2.5 font-semibold text-t-surface">
                    Save
                  </button>
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
