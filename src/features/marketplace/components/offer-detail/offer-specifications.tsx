import { Clock3, FileText, Package, ShieldCheck } from "lucide-react";

import {
  displayOrNA,
  formatPostedAt,
  gradeDisplay,
  processLabel,
  productLabel,
  regionLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";

import { MiniFact, SectionHeading, Spec } from "./detail-parts";

/** What is traded: specifications, description and listing status. */
export function OfferSpecifications({ post }: { post: MarketPost }) {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
        <SectionHeading icon={<Package className="h-5 w-5" />} title="Key specifications" />
        <dl className="mt-4 text-sm">
          <Spec label="Commodity" value={productLabel(post)} />
          <Spec
            label="Origin"
            value={post.region ? `${regionLabel(post.region)}, Ethiopia` : "To be agreed"}
          />
          <Spec label="Grade" value={gradeDisplay(post.grade)} />
          <Spec label="Processing" value={processLabel(post.process)} />
          <Spec label="Trade type" value={transactionLabel(post.transaction)} />
          <Spec label="Packaging" value={displayOrNA(post.packaging)} />
          <Spec label="Reference" value={post.reference} />
        </dl>
      </section>
      <section className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
        <SectionHeading icon={<FileText className="h-5 w-5" />} title="Description" />
        <p className="mt-4 text-sm leading-6 text-t-muted">
          {post.description ??
            "Contact the listing owner for full product specifications and commercial requirements."}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <MiniFact
            icon={<ShieldCheck className="h-4 w-4" />}
            label="Trading status"
            value={post.status}
          />
          <MiniFact
            icon={<Clock3 className="h-4 w-4" />}
            label="Posted"
            value={formatPostedAt(post.postedAt)}
          />
        </div>
      </section>
    </div>
  );
}
