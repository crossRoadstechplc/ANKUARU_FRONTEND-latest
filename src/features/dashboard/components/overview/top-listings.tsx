import { Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";

import { IntentTag } from "@/features/dashboard/components/ui/workspace";
import type { UserIoiRow } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";

/** The trader's listings ranked by inquiries received, top five. */
export function TopListings({ rows }: { rows: UserIoiRow[] }) {
  const ranked = rows
    .filter((row) => row.inquiries > 0)
    .sort((a, b) => b.inquiries - a.inquiries)
    .slice(0, 5);

  if (ranked.length === 0) {
    return (
      <EmptyHint
        icon={Trophy}
        title="No inquiries on your listings yet"
        description="Your most asked-about listings will be ranked here."
      />
    );
  }

  const most = ranked[0]?.inquiries ?? 1;
  return (
    <ol className="space-y-4">
      {ranked.map((row, index) => (
        <li key={row.id}>
          <Link
            to="/dashboard/iois"
            search={{ listing: row.id }}
            className="group flex items-center gap-3"
          >
            <span
              className={cn(
                "grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold",
                index === 0
                  ? "bg-t-primary text-white"
                  : "bg-t-bg text-t-muted ring-1 ring-inset ring-t-border",
              )}
            >
              #{index + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate font-medium text-t-ink group-hover:text-t-primary">
                  {row.product}
                </span>
                <IntentTag intent={row.intent} />
              </span>
              <span className="mt-1 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-t-bg">
                  <span
                    className="block h-full rounded-full bg-t-primary"
                    style={{ width: `${Math.max(8, (row.inquiries / most) * 100)}%` }}
                  />
                </span>
                <span className="shrink-0 text-xs tabular-nums text-t-muted">
                  {row.inquiries} {row.inquiries === 1 ? "inquiry" : "inquiries"}
                </span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
