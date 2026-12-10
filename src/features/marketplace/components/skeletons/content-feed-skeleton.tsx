import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

/** Matches the tender and event cards on the homepage and listing pages. */
export function ContentFeedSkeleton({
  label,
  carousel = false,
  listView = false,
  compact = false,
  className,
}: {
  label: string;
  carousel?: boolean;
  listView?: boolean;
  compact?: boolean;
  className?: string;
}) {
  if (listView || compact) {
    return (
      <LoadingRegion label={label} className={cn("overflow-hidden", className)}>
        <div className={carousel ? "-ml-4 flex py-3" : "flex flex-col gap-4"}>
          {Array.from({ length: carousel ? 4 : 3 }, (_, index) => (
            <div
              key={index}
              aria-hidden
              className={cn(
                "min-w-0",
                carousel &&
                  "shrink-0 basis-[85%] pl-4 sm:basis-[60%] md:basis-[33.3%] lg:basis-1/4",
              )}
            >
              <div className="rounded-xl border border-t-border/70 bg-t-surface p-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="size-16 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="mt-1 h-5 w-3/4" />
                    <Skeleton className="mt-2 h-3 w-1/2" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-4 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </LoadingRegion>
    );
  }

  return (
    <LoadingRegion label={label} className={cn("overflow-hidden", className)}>
      <div
        className={cn(
          carousel ? "-ml-4 flex py-2" : "grid gap-5",
          !carousel && !listView && "sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {Array.from({ length: carousel ? 4 : 3 }, (_, index) => (
          <div
            key={index}
            aria-hidden
            className={cn(
              "min-w-0",
              carousel && "shrink-0 basis-[85%] pl-4 sm:basis-[60%] md:basis-[33.3%] lg:basis-1/4",
            )}
          >
            <div
              className={cn(
                "flex h-full flex-col overflow-hidden rounded-3xl border border-t-border bg-t-surface",
                listView && "sm:flex-row",
              )}
            >
              <Skeleton
                className={cn(
                  "shrink-0 rounded-none",
                  listView
                    ? "aspect-[16/9] sm:aspect-auto sm:w-52"
                    : carousel
                      ? "aspect-[4/3]"
                      : "aspect-[4/3]",
                )}
              />
              <div
                className={cn("flex min-w-0 flex-1 flex-col", listView ? "p-5" : "px-5 pb-5 pt-4")}
              >
                {!carousel && <Skeleton className="mb-2 h-4 w-20" />}
                <Skeleton className="h-5 w-full" />
                <Skeleton className="mt-2 h-5 w-3/4" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-5/6" />
                <Skeleton className="mt-3 h-4 w-1/2" />
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <Skeleton className="h-5 w-28" />
                  {carousel && <Skeleton className="h-7 w-16 rounded-full" />}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
