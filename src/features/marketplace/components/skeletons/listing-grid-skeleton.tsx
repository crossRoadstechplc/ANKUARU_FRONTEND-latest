import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

/** Matches the listing cards: an image, then title, origin, price and quantity. */
function ListingCardSkeleton({ listView, imageClass }: { listView: boolean; imageClass: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-xl border border-t-border bg-t-surface shadow-sm",
        listView && "sm:flex-row",
      )}
    >
      <Skeleton
        className={cn(
          "shrink-0 rounded-none",
          imageClass,
          listView && "sm:aspect-auto sm:min-h-36 sm:w-56",
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-3.5 pb-3 pt-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="mt-2 flex items-end justify-between gap-3">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="mt-1 h-3 w-1/3" />
      </div>
    </div>
  );
}

/** The listing grid while the market loads, laid out like the real grid. */
export function ListingGridSkeleton({
  count = 8,
  listView = false,
  imageClass = "aspect-[16/10]",
  className,
}: {
  count?: number;
  listView?: boolean;
  /** The card's image ratio: 16:10 for `OffersListingCard`, 5:3 for `MarketPostCard`. */
  imageClass?: string;
  className?: string;
}) {
  return (
    <LoadingRegion
      label="Loading listings"
      className={cn(
        "grid gap-3",
        listView ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
        className,
      )}
    >
      {Array.from({ length: count }, (_, index) => (
        <ListingCardSkeleton key={index} listView={listView} imageClass={imageClass} />
      ))}
    </LoadingRegion>
  );
}
