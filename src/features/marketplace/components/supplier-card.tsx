import type { Supplier } from "@/features/marketplace/types/marketplace";

type SupplierCardProps = {
  supplier: Supplier;
  onView: (supplier: Supplier) => void;
};

export function SupplierCard({ supplier, onView }: SupplierCardProps) {
  return (
    <article className="ank-card flex flex-col rounded-2xl bg-t-surface p-5 ring-1 ring-t-border">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-t-primary">{supplier.name}</h3>
        {supplier.verificationStatus === "Verified" && (
          <span className="shrink-0 rounded-full bg-t-success/15 px-2.5 py-1 text-[11px] font-bold text-t-success">
            Verified
          </span>
        )}
      </div>
      <p className="mt-1 text-sm font-semibold text-t-ink/55">{supplier.location}</p>
      <p className="mt-3 text-sm leading-relaxed text-t-ink/70">{supplier.specialization}</p>
      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-t-ink/40">
        {supplier.availableLots} available lots · Demo profile
      </p>
      <p className="mt-2 line-clamp-3 text-sm text-t-ink/65">{supplier.profilePreview}</p>
      <button
        type="button"
        onClick={() => onView(supplier)}
        className="ank-btn mt-5 w-full rounded-xl bg-t-primary px-4 py-2.5 text-sm font-bold text-t-surface"
      >
        View Profile
      </button>
    </article>
  );
}
