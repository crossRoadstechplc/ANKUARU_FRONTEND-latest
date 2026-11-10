import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";

const panel = "rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6";

/** Matches `OfferDetail`: gallery and headline, price panel, then two columns of sections. */
export function OfferDetailSkeleton() {
  return (
    <LoadingRegion label="Loading listing" className="pb-28 md:pb-8">
      <Skeleton className="mb-4 h-11 w-36" />
      <div className="grid items-start gap-4 lg:grid-cols-[1.55fr_0.95fr] lg:gap-5">
        <section>
          <Skeleton className="h-72 rounded-2xl sm:h-96 lg:h-[27rem]" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-full max-w-3xl" />
          </div>
        </section>
        <aside className={panel}>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-5 h-9 w-48" />
          <div className="mt-6 grid grid-cols-2 gap-4">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-6 h-12 w-full rounded-xl" />
          <Skeleton className="mt-3 h-11 w-full rounded-xl" />
        </aside>
      </div>
      <div className="mt-7 grid items-start gap-4 lg:grid-cols-[1.1fr_0.95fr]">
        {[5, 4].map((rows, column) => (
          <section key={column} className={panel}>
            <Skeleton className="h-8 w-48" />
            <div className="mt-4 space-y-4">
              {Array.from({ length: rows }, (_, index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          </section>
        ))}
      </div>
    </LoadingRegion>
  );
}
