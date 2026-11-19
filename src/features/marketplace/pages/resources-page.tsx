import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  FileBarChart,
  type LucideIcon,
  PlayCircle,
  Scale,
  Search,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  fetchPublicResources,
  type Resource,
  type ResourceType,
} from "@/features/admin/api/content.api";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";

const TYPES: { id: ResourceType; label: string; icon: LucideIcon }[] = [
  { id: "Guide", label: "Guides", icon: BookOpen },
  { id: "Report", label: "Reports", icon: FileBarChart },
  { id: "Regulation", label: "Regulations", icon: Scale },
  { id: "Video", label: "Videos", icon: PlayCircle },
];
const TYPE_ICON = Object.fromEntries(TYPES.map((type) => [type.id, type.icon])) as Record<
  ResourceType,
  LucideIcon
>;

const categoryName = (id: string) =>
  id === "all" ? "All commodities" : (CATEGORIES.find((category) => category.id === id)?.name ?? id);

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

/** Guides, reports, regulations and videos published by the team. */
export function ResourcesPage() {
  const query = useQuery({
    queryKey: queryKeys.content.publicResources,
    queryFn: fetchPublicResources,
    staleTime: 60_000,
  });
  const [type, setType] = useState<ResourceType | "all">("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  const resources = useMemo(() => query.data ?? [], [query.data]);
  // Only commodities that have resources, so the filter never leads to an empty page.
  const categories = useMemo(
    () => [...new Set(resources.map((r) => r.category_id).filter((id) => id !== "all"))],
    [resources],
  );
  const term = search.trim().toLowerCase();
  const filtered = resources.filter(
    (resource) =>
      (type === "all" || resource.type === type) &&
      // A resource for "all" commodities applies to every commodity.
      (category === "all" || resource.category_id === category || resource.category_id === "all") &&
      (!term || `${resource.title} ${resource.summary}`.toLowerCase().includes(term)),
  );
  const countFor = (id: ResourceType | "all") =>
    id === "all" ? resources.length : resources.filter((r) => r.type === id).length;

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              Home
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-t-ink">
              Resources
            </span>
          </nav>

          <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-t-ink sm:text-5xl">
            Resources
          </h1>
          <p className="mt-2 max-w-2xl text-t-muted">
            Guides, market reports, regulations and videos to help you trade with confidence.
          </p>

          {/* Type pills, then search and commodity. */}
          <div
            role="group"
            aria-label="Filter by type"
            className="-mx-4 mt-6 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {[{ id: "all" as const, label: "All resources" }, ...TYPES].map(({ id, label }) => {
              const active = type === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setType(id)}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary sm:h-11",
                    active
                      ? "border-t-primary bg-t-primary font-semibold text-white"
                      : "border-t-border text-t-ink hover:border-t-primary hover:text-t-primary",
                  )}
                >
                  {label}
                  {!query.isPending && (
                    <span className={cn("text-xs tabular-nums", active ? "text-white/80" : "text-t-muted")}>
                      {countFor(id)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-b border-t-border pb-6 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-surface px-3.5 focus-within:border-t-primary">
              <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
              <input
                type="search"
                aria-label="Search resources"
                placeholder="Search resources…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="rounded-full p-1 text-t-muted hover:bg-t-soft hover:text-t-ink"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>
            {categories.length > 0 && (
              <label className="flex items-center gap-2 rounded-xl border border-t-border bg-t-surface px-3 text-sm text-t-muted">
                <span className="shrink-0">Commodity</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="min-h-11 min-w-0 flex-1 bg-transparent font-medium text-t-ink outline-none"
                >
                  <option value="all">All</option>
                  {categories.map((id) => (
                    <option key={id} value={id}>
                      {categoryName(id)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="mt-8">
            {query.isPending ? (
              <div role="status" aria-label="Loading resources" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((key) => (
                  <div key={key} className="h-56 animate-pulse rounded-2xl border border-t-border bg-t-surface" />
                ))}
              </div>
            ) : query.isError ? (
              <p role="alert" className="text-sm text-t-muted">
                Resources could not be loaded right now.{" "}
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  className="font-semibold text-t-primary hover:underline"
                >
                  Try again
                </button>
              </p>
            ) : filtered.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-t-border px-4 py-12 text-center text-sm text-t-muted">
                {resources.length
                  ? "No resources match these filters."
                  : "New resources will appear here as soon as they are published."}
              </p>
            ) : (
              <ul role="list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((resource) => (
                  <li key={resource.id}>
                    <ResourceCard resource={resource} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </MarketplaceShell>
  );
}

function ResourceCard({ resource }: { resource: Resource }) {
  const [open, setOpen] = useState(false);
  const Icon = TYPE_ICON[resource.type] ?? BookOpen;
  const hasBody = resource.body.trim() !== "";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-t-border bg-t-surface p-5 transition-shadow hover:shadow-[var(--ank-elev-hover)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-t-soft px-3 py-1 text-xs font-semibold text-t-primary">
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {resource.type}
        </span>
        <time dateTime={resource.created_at} className="text-xs uppercase text-t-muted">
          {dateFormat.format(new Date(resource.created_at))}
        </time>
      </div>
      <h2 className="mt-4 font-display text-lg font-bold leading-snug text-t-ink">{resource.title}</h2>
      <p className="mt-1 text-xs font-medium text-t-muted">{categoryName(resource.category_id)}</p>
      {resource.summary && (
        <p className={cn("mt-3 text-sm leading-relaxed text-t-muted", !open && "line-clamp-3")}>
          {resource.summary}
        </p>
      )}
      {open && hasBody && (
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-t-ink">{resource.body}</p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-4 pt-5">
        {resource.link && (
          <a
            href={resource.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-t-primary hover:underline"
          >
            {resource.type === "Video" ? "Watch" : "Open resource"}
            <ArrowUpRight
              className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </a>
        )}
        {hasBody && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="text-sm font-semibold text-t-ink hover:text-t-primary"
          >
            {open ? "Show less" : "Read more"}
          </button>
        )}
      </div>
    </article>
  );
}
