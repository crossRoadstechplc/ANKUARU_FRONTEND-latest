import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";

/** Mirrors the gallery, product summary and details while a listing loads. */
export function OfferDetailSkeleton() {
  return (
    <LoadingRegion label="Loading listing" className="pb-28 md:pb-8">
      <Skeleton className="h-10 w-40" />
      <Skeleton className="mb-5 mt-2 h-5 w-64" />
      <div className="grid items-start gap-8 lg:grid-cols-[1.08fr_1fr] lg:gap-10">
        <div>
          <Skeleton className="aspect-[5/4] w-full rounded-2xl" />
          <Skeleton className="mt-3 size-18 rounded-lg" />
        </div>
        <div>
          <Skeleton className="h-7 w-36 rounded-full" />
          <Skeleton className="mt-3 h-10 w-3/4" />
          <Skeleton className="mt-3 h-5 w-1/2" />
          <Skeleton className="mt-6 h-10 w-2/3" />
          <Skeleton className="mt-2 h-5 w-full" />
          <div className="mt-4 grid grid-cols-2 gap-6 border-y border-t-border py-4">
            {[0, 1].map((index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 py-4">
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="h-8 w-40" />
          </div>
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="mt-4 h-12 w-full rounded-lg" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-11 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="mt-10 border-t border-t-border pt-5">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-5 w-full max-w-3xl" />
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-5 w-3/4" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
