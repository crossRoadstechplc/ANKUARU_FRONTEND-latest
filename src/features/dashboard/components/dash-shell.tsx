import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export function DashPanel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("dash-panel rounded-lg border border-t-border bg-t-surface", className)}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-t-border px-4 py-3 sm:px-5">
        <h2 className="text-base font-semibold text-t-ink">{title}</h2>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
