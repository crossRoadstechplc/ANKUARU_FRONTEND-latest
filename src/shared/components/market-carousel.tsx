import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

/** Horizontally swipeable card rail — scroll/drag/swipe works without arrow buttons. */
export function MarketCarousel({
  children,
  className,
  label,
  title,
  count,
  action,
}: {
  children: ReactNode;
  className?: string;
  label: string;
  title?: string;
  count?: string;
  action?: ReactNode;
}) {
  const railRef = useRef<HTMLDivElement>(null);

  const { t } = useLanguage();
  const scrollByDir = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.75), behavior: "smooth" });
  };

  return (
    <section className={cn("w-full", className)} aria-label={label}>
      <div className="mb-3 flex items-end justify-between gap-2">
        <div className="min-w-0">
          {title && (
            <h2 className="font-display text-xl font-bold tracking-tight text-t-primary sm:text-2xl">
              {title}
            </h2>
          )}
          {count && <p className="mt-1 text-sm font-medium text-t-ink/50">{count}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {action}
          <button
            type="button"
            aria-label={t("common.scrollLeft")}
            onClick={() => scrollByDir(-1)}
            className="ank-btn hidden h-8 w-8 place-items-center rounded-full border border-t-border bg-t-surface text-t-primary hover:bg-t-bg sm:grid"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={t("common.scrollRight")}
            onClick={() => scrollByDir(1)}
            className="ank-btn hidden h-8 w-8 place-items-center rounded-full border border-t-border bg-t-surface text-t-primary hover:bg-t-bg sm:grid"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        tabIndex={0}
        className="ank-rail flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}

export function MarketSlide({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("snap-start shrink-0", className)}>{children}</div>;
}
