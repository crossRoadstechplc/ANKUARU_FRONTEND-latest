import { Link } from "@tanstack/react-router";
import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { useState } from "react";

import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { useLanguage } from "@/shared/i18n/use-language";
import {
  displayOrNA,
  formatMoney,
  formatPostedDate,
  gradeDisplay,
  processLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { listingSummary } from "@/features/marketplace/lib/listing-summary";
import { MAX_COMPARE, useCompareStore } from "@/features/marketplace/stores/compare-store";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

type Row = { label: string; value: (post: MarketPost) => string };

const ROWS: Row[] = [
  { label: "Quantity", value: (post) => listingSummary(post).quantity },
  { label: "Origin", value: (post) => listingSummary(post).location },
  { label: "Grade", value: (post) => gradeDisplay(post.grade) },
  { label: "Processing", value: (post) => processLabel(post.process) },
  { label: "Trade type", value: (post) => transactionLabel(post.transaction) },
  { label: "Packaging", value: (post) => displayOrNA(post.packaging) },
  { label: "Availability", value: (post) => listingSummary(post).availability ?? "Not stated" },
  { label: "Status", value: (post) => post.status },
  { label: "Listed by", value: (post) => listingSummary(post).publisher },
  { label: "Posted", value: (post) => formatPostedDate(post.postedAt) || "—" },
];

/**
 * The listings picked for comparison: a bar pinned to the bottom of the
 * results, and a side-by-side table once two or more are picked.
 */
export function CompareTray({ posts, showPrices }: { posts: MarketPost[]; showPrices: boolean }) {
  const ids = useCompareStore((state) => state.ids);
  const remove = useCompareStore((state) => state.remove);
  const clear = useCompareStore((state) => state.clear);
  const [open, setOpen] = useState(false);
  // Listings that left the market drop out of the comparison.
  const picked = ids.flatMap((id) => posts.find((post) => post.id === id) ?? []);
  if (picked.length === 0) return null;

  return (
    <>
      <div
        role="region"
        aria-label="Listings to compare"
        className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 px-4 md:bottom-4"
      >
        <div className="theme-digital mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-t-border bg-t-surface/95 p-2.5 text-t-ink shadow-lg backdrop-blur">
          <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto ank-rail">
            {picked.map((post) => (
              <li
                key={post.id}
                className="inline-flex max-w-44 shrink-0 items-center gap-1 rounded-full bg-t-bg py-1 pl-3 pr-1 text-xs font-medium"
              >
                <span className="truncate">{post.productName}</span>
                <button
                  type="button"
                  onClick={() => remove(post.id)}
                  aria-label={`Remove ${post.productName} from comparison`}
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-t-muted hover:bg-t-surface hover:text-t-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </li>
            ))}
            {picked.length < MAX_COMPARE && (
              <li className="hidden shrink-0 items-center px-2 text-[11px] text-t-muted sm:inline-flex">
                Add up to {MAX_COMPARE - picked.length} more
              </li>
            )}
          </ul>
          <button
            type="button"
            onClick={clear}
            className="min-h-9 px-2 text-xs text-t-muted underline underline-offset-2"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={picked.length < 2}
            onClick={() => setOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-t-primary px-3.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            <GitCompareArrows className="h-4 w-4" aria-hidden />
            {picked.length < 2 ? "Pick one more to compare" : `Compare ${picked.length}`}
          </button>
        </div>
      </div>
      <CompareDialog
        open={open && picked.length >= 2}
        onOpenChange={setOpen}
        posts={picked}
        showPrices={showPrices}
        onRemove={remove}
      />
    </>
  );
}

function CompareDialog({
  open,
  onOpenChange,
  posts,
  showPrices,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  posts: MarketPost[];
  showPrices: boolean;
  onRemove: (id: string) => void;
}) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const priced = posts.filter((post) => post.priceAmount != null);
  const lowest =
    showPrices && priced.length >= 2
      ? Math.min(...priced.map((post) => post.priceAmount!))
      : undefined;
  const rows = onlyDifferences
    ? ROWS.filter((row) => new Set(posts.map(row.value)).size > 1)
    : ROWS;
  // Visitors get no prices from the API: a sign-in prompt stands in.
  const { locked } = useShowPrices();
  const { t } = useLanguage();
  const priceText = (post: MarketPost) =>
    locked
      ? t("card.priceLocked")
      : post.priceAmount == null
        ? "Price on request"
        : `${maskPrice(formatMoney(post.priceAmount, post.priceCurrency), showPrices)}${post.priceUnit ? ` / ${post.priceUnit}` : ""}`;
  const pricesDiffer = new Set(posts.map(priceText)).size > 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 border-t-border bg-t-surface p-0 text-t-ink">
        <DialogHeader className="shrink-0 border-b border-t-border px-5 py-4 pr-12 text-left">
          <DialogTitle>Compare listings</DialogTitle>
          <DialogDescription className="text-t-muted">
            {posts.length} listings side by side.
          </DialogDescription>
          <label className="mt-2 inline-flex w-fit cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={onlyDifferences}
              onChange={(event) => setOnlyDifferences(event.target.checked)}
              className="h-4 w-4 accent-[var(--t-primary)]"
            />
            Only show differences
          </label>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[36rem] border-collapse text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-20 w-32 bg-t-surface p-3 text-left text-xs font-medium text-t-muted"
                >
                  <span className="sr-only">Detail</span>
                </th>
                {posts.map((post) => (
                  <th
                    key={post.id}
                    scope="col"
                    className="sticky top-0 z-10 bg-t-surface p-3 text-left align-top font-normal"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={cn(
                            "inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            post.intent === "buy"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-emerald-100 text-emerald-900",
                          )}
                        >
                          {post.intent === "buy" ? "Buy request" : "Sell offer"}
                        </span>
                        <p className="mt-1.5 font-display text-sm font-semibold leading-5">
                          {post.productName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(post.id)}
                        aria-label={`Remove ${post.productName} from comparison`}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-t-muted hover:bg-t-bg hover:text-t-ink"
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(!onlyDifferences || pricesDiffer) && (
                <tr className="border-t border-t-border">
                  <th
                    scope="row"
                    className="sticky left-0 bg-t-surface p-3 text-left text-xs font-medium text-t-muted"
                  >
                    Price
                  </th>
                  {posts.map((post) => (
                    <td key={post.id} className="p-3 align-top">
                      <span className="font-display text-base font-bold tabular-nums">
                        {priceText(post)}
                      </span>
                      {lowest != null && post.priceAmount === lowest && (
                        <span className="ml-2 rounded-full bg-t-success/10 px-2 py-0.5 text-[11px] font-semibold text-t-success">
                          Lowest
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              )}
              {rows.map((row) => (
                <tr key={row.label} className="border-t border-t-border">
                  <th
                    scope="row"
                    className="sticky left-0 bg-t-surface p-3 text-left text-xs font-medium text-t-muted"
                  >
                    {row.label}
                  </th>
                  {posts.map((post) => (
                    <td key={post.id} className="p-3 align-top">
                      {row.value(post)}
                    </td>
                  ))}
                </tr>
              ))}
              {onlyDifferences && rows.length === 0 && !pricesDiffer && (
                <tr className="border-t border-t-border">
                  <td colSpan={posts.length + 1} className="p-6 text-center text-t-muted">
                    These listings match on every detail.
                  </td>
                </tr>
              )}
              <tr className="border-t border-t-border">
                <th scope="row" className="sticky left-0 bg-t-surface p-3">
                  <span className="sr-only">Open listing</span>
                </th>
                {posts.map((post) => (
                  <td key={post.id} className="p-3">
                    <Link
                      to="/explore/offers/$postId"
                      params={{ postId: post.id }}
                      search={true}
                      state={{ fromBrowse: true }}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-t-primary/8 px-3 text-xs font-semibold text-t-primary hover:bg-t-primary hover:text-white"
                    >
                      Open listing
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
