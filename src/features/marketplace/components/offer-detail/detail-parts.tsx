import { FileText } from "lucide-react";
import type { ReactNode } from "react";

export function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 py-2">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-t-muted">
        <span className="text-t-primary">{icon}</span>
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-semibold text-t-ink">{value}</dd>
    </div>
  );
}

export function SectionHeading({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-t-ink">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-t-primary/10 text-t-primary">
        {icon}
      </span>
      {title}
    </h2>
  );
}

export function DocumentLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-t-border bg-t-bg px-3 py-2 text-xs font-semibold text-t-ink">
      <FileText className="h-4 w-4 shrink-0 text-red-500" />
      {label}
    </div>
  );
}

export function MiniFact({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="min-w-0 py-1">
      <p className="flex items-center gap-1.5 text-xs text-t-muted">
        <span className="text-t-primary">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-xs font-semibold text-t-ink">{value}</p>
    </div>
  );
}

export function Spec({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-t-border py-3">
      <dt className="text-xs text-t-muted">{label}</dt>
      <dd className="mt-1 font-semibold text-t-ink">{value}</dd>
    </div>
  );
}
