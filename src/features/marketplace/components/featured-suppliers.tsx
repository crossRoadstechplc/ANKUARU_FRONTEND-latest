import { useState } from "react";

import { Reveal } from "@/shared/components/reveal";
import { SupplierCard } from "@/features/marketplace/components/supplier-card";
import { SupplierPreview } from "@/features/marketplace/components/supplier-preview";
import { suppliers } from "@/features/marketplace/data/suppliers";
import type { Supplier } from "@/features/marketplace/types/marketplace";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { Store } from "lucide-react";

export function FeaturedSuppliers() {
  const [selected, setSelected] = useState<Supplier | null>(null);

  return (
    <section
      id="suppliers"
      className="scroll-mt-20 bg-t-surface/60 py-14"
      aria-labelledby="suppliers-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <p className="text-xs font-bold uppercase tracking-widest text-t-ink/45">
            Featured suppliers
          </p>
          <h2
            id="suppliers-heading"
            className="mt-2 font-display text-3xl font-bold text-t-primary sm:text-4xl"
          >
            Supplier organizations
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-t-ink/65 sm:text-base">
            Discover cooperatives, exporters, and aggregators in the supplier directory.
          </p>
        </Reveal>

        {suppliers.length === 0 && (
          <EmptyHint
            className="mt-6"
            icon={Store}
            title="Supplier profiles are on their way"
            description="Verified cooperatives and exporters will be listed here. Selling? Post an offer and buyers can find you."
            action={
              <PostAuthLink intent="sell" className={emptyHintActionClass}>
                Post a sell offer
              </PostAuthLink>
            }
          />
        )}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {suppliers.map((supplier) => (
            <SupplierCard key={supplier.id} supplier={supplier} onView={setSelected} />
          ))}
        </div>
      </div>

      <SupplierPreview
        supplier={selected}
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </section>
  );
}
