import { formatIndicativePrice, formatQty } from "@/shared/lib/format";
import type { CoffeeLot, Supplier } from "@/features/marketplace/types/marketplace";

type CoffeeLotCardProps = {
  lot: CoffeeLot;
  supplier?: Supplier | undefined;
  onViewDetails: (lot: CoffeeLot) => void;
  onRequestQuote: (lot: CoffeeLot) => void;
};

export function CoffeeLotCard({
  lot,
  supplier,
  onViewDetails,
  onRequestQuote,
}: CoffeeLotCardProps) {
  return (
    <article className="ank-card flex flex-col overflow-hidden rounded-2xl bg-t-surface ring-1 ring-t-border">
      <div className="relative">
        <img
          src={lot.imageUrl}
          alt={`${lot.name} — ${lot.origin} coffee`}
          loading="lazy"
          decoding="async"
          className="aspect-[16/10] w-full object-cover"
        />
        <span className="absolute left-2.5 top-2.5 rounded-md bg-t-money px-2 py-1 text-[11px] font-bold text-t-ink">
          {lot.origin}
        </span>
        {lot.featured && (
          <span className="absolute right-2.5 top-2.5 rounded-md bg-t-primary px-2 py-1 text-[11px] font-semibold text-t-surface">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="text-[11px] font-semibold text-t-success">
            {supplier?.verificationStatus === "Verified" ? "✓ " : ""}
            {supplier?.name ?? "Supplier"}
          </p>
          <h3 className="mt-1 font-display text-lg font-bold leading-snug text-t-primary">
            {lot.name}
          </h3>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-t-ink/40">
            {lot.demoLabel ?? "Demonstration listing"}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-xs">
          <Spec label="Grade" value={lot.grade} />
          <Spec label="Process" value={lot.processingMethod} />
          <Spec label="Quantity" value={formatQty(lot.availableQuantityKg)} />
          <Spec
            label="Indicative price"
            value={formatIndicativePrice(lot.indicativePriceUsdPerKg)}
            emphasize
          />
        </dl>

        <div className="mt-auto flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => onViewDetails(lot)}
            className="ank-btn flex-1 rounded-xl border-2 border-t-primary px-3 py-2.5 text-sm font-bold text-t-primary"
          >
            View Details
          </button>
          <button
            type="button"
            onClick={() => onRequestQuote(lot)}
            className="ank-btn flex-1 rounded-xl bg-t-cta px-3 py-2.5 text-sm font-bold text-t-surface"
          >
            Request Quote
          </button>
        </div>
      </div>
    </article>
  );
}

function Spec({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <div className="rounded-lg bg-t-bg px-2.5 py-2 ring-1 ring-t-border">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-t-ink/40">{label}</dt>
      <dd
        className={
          emphasize
            ? "mt-0.5 font-display text-sm font-bold text-t-primary"
            : "mt-0.5 font-semibold"
        }
      >
        {value}
      </dd>
    </div>
  );
}
