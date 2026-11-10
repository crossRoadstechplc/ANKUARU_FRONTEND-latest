import { useState } from "react";

import { Reveal } from "@/shared/components/reveal";
import { RfqCard } from "@/features/marketplace/components/rfq-card";
import { RfqPreview } from "@/features/marketplace/components/rfq-preview";
import { rfqs } from "@/features/marketplace/data/rfqs";
import type { RfqOpportunity } from "@/features/marketplace/types/marketplace";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { FileSearch } from "lucide-react";

export function RfqOpportunities() {
  const [selected, setSelected] = useState<RfqOpportunity | null>(null);

  return (
    <section
      id="rfq-opportunities"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 py-10 sm:px-6"
      aria-labelledby="rfq-heading"
    >
      <Reveal>
        <p className="text-xs font-bold uppercase tracking-widest text-t-ink/45">
          RFQ opportunities
        </p>
        <h2
          id="rfq-heading"
          className="mt-2 font-display text-3xl font-bold text-t-primary sm:text-4xl"
        >
          Active buyer requests
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-t-ink/65 sm:text-base">
          RFQs enable buyers to request structured commercial quotations from eligible suppliers.
        </p>
      </Reveal>

      {rfqs.length === 0 && (
        <EmptyHint
          className="mt-6"
          icon={FileSearch}
          title="No open buyer requests right now"
          description="Buyers' requests for quotes will appear here. Need coffee? Post a request and sellers will come to you."
          action={
            <PostAuthLink intent="buy" className={emptyHintActionClass}>
              Post a buy request
            </PostAuthLink>
          }
        />
      )}
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {rfqs.map((rfq) => (
          <RfqCard key={rfq.id} rfq={rfq} onView={setSelected} />
        ))}
      </div>

      <RfqPreview
        rfq={selected}
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </section>
  );
}
