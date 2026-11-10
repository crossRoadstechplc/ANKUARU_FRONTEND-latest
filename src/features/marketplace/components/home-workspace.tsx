import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ClipboardList, UserRound } from "lucide-react";

const tools = [
  { label: "My listings", to: "/dashboard/iois", icon: ClipboardList },
  { label: "Profile", to: "/dashboard/profile", icon: UserRound },
] as const;

export function HomeWorkspace() {
  return (
    <section
      aria-labelledby="workspace-heading"
      className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16"
    >
      <div className="rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8 lg:grid lg:grid-cols-[1fr_1.4fr] lg:items-center lg:gap-10">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-t-muted">
            Trader workspace
          </span>
          <h2
            id="workspace-heading"
            className="mt-3 max-w-sm font-display text-2xl font-semibold leading-tight text-t-ink sm:text-3xl"
          >
            Your business, in one place.
          </h2>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-t-primary hover:underline"
          >
            Open workspace <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:mt-0">
          {tools.map(({ label, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-20 items-center gap-3 rounded-2xl border border-t-border bg-t-bg/50 p-4 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary/30 hover:bg-t-primary/5"
            >
              <Icon className="h-5 w-5 shrink-0 text-t-primary" aria-hidden />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
