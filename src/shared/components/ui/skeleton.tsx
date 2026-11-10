import { cn } from "@/shared/lib/utils";

/** A placeholder block; hidden from assistive tech, and still when motion is reduced. */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-md bg-t-ink/10 motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

/** Announces a loading region once, for screen readers, around its skeletons. */
function LoadingRegion({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export { LoadingRegion, Skeleton };
