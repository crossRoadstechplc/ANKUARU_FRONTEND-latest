import { Link } from "@tanstack/react-router";

const categories = [
  { name: "Electronics", count: "0", icon: "⌁" },
  { name: "Textiles", count: "0", icon: "◈" },
  { name: "Home & Living", count: "0", icon: "⌂" },
  { name: "Coffee & Spice", count: "0", icon: "☕" },
  { name: "Leather", count: "0", icon: "◇" },
  { name: "Groceries", count: "0", icon: "◎" },
];

const products: { name: string; seller: string; price: number; old: number | null; tag: string }[] =
  [];

const ledger: [string, string, string][] = [];

const birr = (n: number) => `ETB ${n.toLocaleString("en-US")}`;

export function TradePage() {
  return (
    <div className="theme-trade min-h-screen bg-t-bg font-sans text-t-ink">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b-2 border-t-primary bg-t-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-4">
          <span className="font-display text-2xl font-bold text-t-primary">Tradehouse</span>
          <div className="hidden flex-1 items-center rounded-xl border-2 border-t-border bg-t-bg md:flex">
            <span className="border-r-2 border-t-border px-4 py-2.5 text-sm font-semibold">
              All
            </span>
            <input
              className="flex-1 bg-transparent px-4 py-2.5 text-sm outline-none"
              placeholder="Search the market ledger"
            />
            <button className="m-1 rounded-lg bg-t-primary px-4 py-1.5 text-sm font-bold text-t-surface">
              Search
            </button>
          </div>
          <nav className="ml-auto flex items-center gap-5 text-sm font-semibold">
            <a href="#" className="hidden sm:inline">
              Sell with us
            </a>
            <a href="#">Sign in</a>
            <span className="rounded-full bg-t-money px-3 py-1 font-bold text-t-ink">Cart · 0</span>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-none border-2 border-t-primary px-3 py-1 text-sm font-bold tracking-wide uppercase text-t-primary">
            <span className="h-2 w-2 rounded-full bg-t-success" /> Every deal sealed & stamped
          </span>
          <h1 className="mt-5 font-display text-5xl font-bold leading-[1.05] text-t-primary md:text-6xl">
            The market is open. Every order signed in wax.
          </h1>
          <p className="mt-5 max-w-xl text-lg opacity-75">
            A commerce platform built on the ledger: transparent prices, escrow-held payments, and a
            seal on every verified seller.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="rounded-none bg-t-cta px-6 py-3.5 font-bold text-t-surface shadow-lg shadow-t-cta/30">
              Open the ledger
            </button>
            <button className="rounded-none border-2 border-t-primary px-6 py-3 font-bold text-t-primary">
              Become a merchant
            </button>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {["Electronics", "Textiles", "Coffee", "Leather"].map((c) => (
              <span
                key={c}
                className="rounded-none bg-t-surface px-4 py-1.5 text-sm ring-1 ring-t-border"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
        {/* Ledger card */}
        <div className="relative">
          <div className="rounded-none border-2 border-t-primary bg-t-surface p-6 shadow-xl">
            <div className="flex items-center justify-between border-b-2 border-t-border pb-3">
              <span className="font-display text-lg font-bold text-t-primary">Trade entries</span>
              <span className="bg-t-money px-3 py-1 text-xs font-extrabold text-t-ink">
                No entries yet
              </span>
            </div>
            <dl className="mt-4 grid gap-3 text-sm">
              {ledger.map(([label, value, status]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-t-border pb-2"
                >
                  <dt className="opacity-60">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                  <dd
                    className={`font-bold ${status.includes("✓") ? "text-t-success" : "text-t-cta"}`}
                  >
                    {status}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 aspect-[16/9] grid place-items-center rounded-none bg-t-bg border-2 border-dashed border-t-border">
              <span className="grid h-24 w-24 place-items-center rounded-full border-4 border-t-primary font-display text-lg font-bold text-t-primary rotate-[-8deg]">
                No entries
              </span>
            </div>
            <button className="mt-5 w-full rounded-none bg-t-cta py-3 font-bold text-t-surface">
              No deal selected
            </button>
          </div>
          <div className="absolute -bottom-5 -right-5 rounded-none bg-t-success px-4 py-3 text-t-surface shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Trust green</p>
            <p className="font-display text-xl font-bold">No trade history</p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-3xl font-bold text-t-primary">Market aisles</h2>
          <a href="#" className="text-sm font-bold text-t-cta">
            Full index →
          </a>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <div
              key={c.name}
              className="rounded-none border-2 border-t-border bg-t-surface p-5 transition hover:border-t-primary hover:-translate-y-1"
            >
              <div className="grid h-12 w-12 place-items-center bg-t-bg text-2xl text-t-primary">
                {c.icon}
              </div>
              <p className="mt-4 font-bold">{c.name}</p>
              <p className="text-sm opacity-60">{c.count} entries</p>
            </div>
          ))}
        </div>
      </section>

      {/* Products */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-3xl font-bold text-t-primary">Entries of the week</h2>
          <a href="#" className="text-sm font-bold text-t-cta">
            All entries →
          </a>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.length === 0 && <p className="text-sm opacity-60">No products available.</p>}
          {products.map((p) => (
            <article
              key={p.name}
              className="group flex flex-col rounded-none border-2 border-t-border bg-t-surface p-4 transition hover:border-t-primary hover:shadow-lg"
            >
              <div className="relative aspect-square border border-t-border bg-t-bg">
                <span className="absolute left-3 top-3 bg-t-money px-2.5 py-1 text-xs font-extrabold text-t-ink">
                  {p.tag}
                </span>
                <button
                  className="absolute right-3 top-3 grid h-8 w-8 place-items-center border border-t-border bg-t-surface"
                  aria-label="Save"
                >
                  ♡
                </button>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-t-success">
                <span className="grid h-4 w-4 place-items-center border border-t-success text-[10px] text-t-success">
                  ✓
                </span>
                {p.seller}
              </p>
              <h3 className="mt-1 font-bold">{p.name}</h3>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-xl font-bold text-t-primary">
                  {birr(p.price)}
                </span>
                {p.old && <span className="text-sm line-through opacity-50">{birr(p.old)}</span>}
              </div>
              <button className="mt-4 rounded-none bg-t-cta py-2.5 text-sm font-bold text-t-surface opacity-95 group-hover:opacity-100">
                Buy now
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-4 rounded-none border-2 border-t-primary bg-t-surface p-8 md:grid-cols-3">
          {[
            [
              "Escrow by default",
              "Buyers' money is held in the ledger until delivery is confirmed.",
            ],
            [
              "The wax seal",
              "Sellers are ID-checked and quality-audited before their first listing.",
            ],
            ["Ledger transparency", "Every price change is recorded — no hidden fees, ever."],
          ].map(([t, d]) => (
            <div key={t} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center bg-t-success font-bold text-t-surface">
                ✓
              </span>
              <div>
                <p className="font-bold text-t-primary">{t}</p>
                <p className="text-sm opacity-70">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Seller CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-none bg-t-primary p-10 text-t-surface md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-4xl font-bold">Ready to make your first entry?</h2>
            <p className="mt-2 opacity-80">
              Register your trade in minutes and sell to buyers across Ethiopia.
            </p>
          </div>
          <button className="rounded-none bg-t-money px-6 py-3.5 font-extrabold text-t-ink">
            Open your merchant account
          </button>
        </div>
      </section>

      <footer className="border-t-2 border-t-primary bg-t-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm">
          <span className="font-display text-lg font-bold text-t-primary">Tradehouse</span>
          <span className="opacity-60">© 2026 Tradehouse · Sample marketplace</span>
          <Link to="/" className="font-semibold text-t-cta">
            ← Back to theme explorer
          </Link>
        </div>
      </footer>
    </div>
  );
}
