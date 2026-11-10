import {
  CalendarDays,
  Clock3,
  FileText,
  Globe2,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { regionLabel } from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";

import { DocumentLabel, MiniFact, SectionHeading } from "./detail-parts";

/** Who is trading: the trader, their location and documents. */
export function OfferTrader({ post }: { post: MarketPost }) {
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
        <SectionHeading
          icon={<ShieldCheck className="h-5 w-5" />}
          title={post.intent === "buy" ? "Buyer information" : "Supplier information"}
        />
        <div className="mt-4 flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-t-primary/10 text-lg font-extrabold text-t-primary">
            {post.displayName.slice(0, 1)}
          </div>
          <div>
            <p className="font-bold text-t-ink">{post.displayName}</p>
            <p className="mt-0.5 text-sm text-t-muted">
              {post.intent === "buy" ? "Buyer" : "Farm / exporter"} · Ethiopia
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <MiniFact
            icon={<CalendarDays className="h-4 w-4" />}
            label="Member since"
            value={post.memberSince ?? "—"}
          />
          <MiniFact
            icon={<Package className="h-4 w-4" />}
            label="Total listings"
            value={post.activeListings != null ? String(post.activeListings) : "—"}
          />
          <MiniFact
            icon={<Clock3 className="h-4 w-4" />}
            label="Response time"
            value={post.responseTime ?? "Not listed"}
          />
          <MiniFact
            icon={<Phone className="h-4 w-4" />}
            label="Verification"
            value={post.phoneVerified ? "Phone verified" : "Pending"}
          />
        </div>
      </section>
      <section className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
        <SectionHeading icon={<MapPin className="h-5 w-5" />} title="Location" />
        <div className="mt-4 grid grid-cols-[1fr_7rem] gap-4">
          <dl className="grid grid-cols-2 gap-3">
            <MiniFact icon={<MapPin className="h-4 w-4" />} label="Country" value="Ethiopia" />
            <MiniFact
              icon={<Globe2 className="h-4 w-4" />}
              label="Region"
              value={regionLabel(post.region)}
            />
          </dl>
          <div className="grid min-h-24 place-items-center rounded-xl bg-[radial-gradient(circle_at_55%_46%,var(--t-primary)_0_5px,transparent_6px),linear-gradient(135deg,var(--t-soft),var(--t-bg))] text-center text-xs font-semibold text-t-muted">
            Ethiopia
          </div>
        </div>
      </section>
      <section className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
        <SectionHeading icon={<FileText className="h-5 w-5" />} title="Documents" />
        <p className="mt-3 text-sm text-t-muted">
          Trade documents and certificates are shared securely when available.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <DocumentLabel label="Quality details" />
          <DocumentLabel label="Trade terms" />
        </div>
      </section>
    </div>
  );
}
