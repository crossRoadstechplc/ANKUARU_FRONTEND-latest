import { SlidersHorizontal } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { useIsMobile } from "@/shared/hooks/use-mobile";

import { OffersSidebar } from "@/features/marketplace/components/offers-sidebar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/components/ui/sheet";
import { useLanguage } from "@/shared/i18n/use-language";

/** The filters in a sheet: from the bottom on phones, from the right on larger screens. */
export function FilterSheet({
  activeCount,
  onShowResults,
  ...sidebar
}: ComponentProps<typeof OffersSidebar> & {
  activeCount: number;
  /** Called after "Show results" closes the sheet, e.g. to scroll to them. */
  onShowResults?: () => void;
}) {
  const { t, tp } = useLanguage();
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-t-primary/50 px-3 text-xs font-semibold text-t-primary transition-colors hover:bg-t-primary/5"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          {t("common.filters")}
          {activeCount > 0 && (
            <span className="rounded-full bg-t-primary/10 px-1.5 text-t-primary">
              {activeCount}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent
        side={mobile ? "bottom" : "right"}
        className={
          mobile
            ? "theme-digital flex h-[90dvh] flex-col gap-0 rounded-t-2xl border-t-border bg-t-surface p-0 text-t-ink"
            : "theme-digital flex w-full flex-col gap-0 border-t-border bg-t-surface p-0 text-t-ink sm:max-w-sm"
        }
      >
        <SheetHeader className="shrink-0 border-b border-t-border px-4 py-4 text-left">
          <SheetTitle>{t("filter.sheetTitle")}</SheetTitle>
          <SheetDescription>{t("filter.sheetText")}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <OffersSidebar {...sidebar} />
        </div>
        <div className="shrink-0 border-t border-t-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              // Wait for the sheet to release the page scroll before moving it.
              if (onShowResults) window.setTimeout(onShowResults, 350);
            }}
            className="min-h-11 w-full rounded-xl bg-t-primary text-sm font-semibold text-white"
          >
            {tp("filter.showResults", sidebar.resultCount)}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
