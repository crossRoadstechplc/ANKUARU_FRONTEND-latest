import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";
import { useLanguage } from "@/shared/i18n/use-language";

/** Matches the overview's metric cards: title, figure and chart, or `count` of them. */
export function KpiGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-[10fr_7fr_7fr]">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-lg border border-t-border bg-t-surface">
          <div className="border-b border-t-border px-5 py-4">
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="p-5">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="mt-4 h-24 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function TableRows({ rows }: { rows: number }) {
  return (
    <div className="divide-y divide-t-border">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 py-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-12 rounded-full" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

/** Rows of a dashboard table, inside its existing panel. */
export function TableRowsSkeleton({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <LoadingRegion label={label}>
      <TableRows rows={rows} />
    </LoadingRegion>
  );
}

/** Matches an inquiry card: icon, heading, message and status. */
export function InquiryListSkeleton({ count = 3 }: { count?: number }) {
  const { t } = useLanguage();
  return (
    <LoadingRegion label={t("inq.loading")} className="grid gap-3">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex gap-3 rounded-lg border border-t-border bg-t-surface p-4">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-4 w-full" />
          </div>
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A dashboard page's content area while its code or data loads. */
export function DashboardContentSkeleton() {
  const { t } = useLanguage();
  return (
    <LoadingRegion label={t("dash.loading")} className="space-y-5">
      <KpiGridSkeleton />
      <Skeleton className="h-7 w-56" />
      <div className="rounded-lg border border-t-border bg-t-surface p-4 sm:p-5">
        <Skeleton className="h-6 w-40" />
        <div className="mt-4">
          <TableRows rows={4} />
        </div>
      </div>
    </LoadingRegion>
  );
}
