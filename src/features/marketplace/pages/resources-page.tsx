import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarRange,
  ChevronRight,
  Download,
  FileBarChart,
  type LucideIcon,
  PlayCircle,
  Scale,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";

import {
  fetchPublicResources,
  type Resource,
  type ResourceType,
} from "@/features/admin/api/content.api";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { formatNewsDate } from "@/features/marketplace/data/news";
import { dateTile } from "@/features/marketplace/lib/content-details";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

const TYPES: { id: ResourceType; label: string; icon: LucideIcon }[] = [
  { id: "Report", label: "Reports", icon: FileBarChart },
  { id: "Guide", label: "Guides", icon: BookOpen },
  { id: "Regulation", label: "Regulations", icon: Scale },
  { id: "Video", label: "Videos", icon: PlayCircle },
];
const TYPE_ICON = Object.fromEntries(TYPES.map((type) => [type.id, type.icon])) as Record<
  ResourceType,
  LucideIcon
>;

const categoryName = (id: string) =>
  id === "all"
    ? "All commodities"
    : (CATEGORIES.find((category) => category.id === id)?.name ?? id);

/** Text without pasted web addresses (the file has its own button). */
const cleanText = (value: string) =>
  value
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+:\s*(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The week a price sheet covers, e.g. "Sep 29 – Oct 5, 2026", read from its English line. */
function periodOf(resource: Resource): string | null {
  const match =
    /from\s+([A-Za-z]{3,9})\.?\s+(\d{1,2})\s+to\s+(?:([A-Za-z]{3,9})\.?\s+)?(\d{1,2})\s*[/,]?\s*(\d{4})/i.exec(
      `${resource.summary}\n${resource.body}`,
    );
  if (!match) return null;
  const [, fromMonth, fromDay, toMonth, toDay, year] = match;
  const short = (month: string) => month.slice(0, 3).replace(/^\w/, (c) => c.toUpperCase());
  return `${short(fromMonth!)} ${fromDay} – ${short(toMonth ?? fromMonth!)} ${toDay}, ${year}`;
}

/** What the link opens, from its file extension. */
function fileKind(link: string, type: ResourceType): string {
  if (type === "Video") return "Video";
  let path = link;
  try {
    path = decodeURIComponent(new URL(link).pathname);
  } catch {
    /* keep the raw link */
  }
  const extension = /\.([a-z0-9]{2,5})$/i.exec(path)?.[1]?.toLowerCase();
  if (extension === "xlsx" || extension === "xls" || extension === "csv") return "Excel";
  if (extension === "pdf") return "PDF";
  if (extension === "doc" || extension === "docx") return "Word";
  if (extension === "ppt" || extension === "pptx") return "Slides";
  return "";
}

type Filters = {
  search: string;
  type: ResourceType | "all";
  category: string;
  from: string;
  to: string;
  sort: "newest" | "oldest";
};
const defaultFilters: Filters = {
  search: "",
  type: "all",
  category: "all",
  from: "",
  to: "",
  sort: "newest",
};

/** Market reports, price sheets and guides from the past three months, like Events and Tenders. */
export function ResourcesPage() {
  const query = useQuery({
    queryKey: queryKeys.content.publicResources,
    queryFn: fetchPublicResources,
    staleTime: 60_000,
  });
  const [filters, setFilters] = useState<Filters>({ ...defaultFilters });
  const [panelOpen, setPanelOpen] = useState(false);
  const update = (patch: Partial<Filters>) => setFilters((current) => ({ ...current, ...patch }));

  const items = query.data ?? [];
  // Only commodities and types that have resources, so no filter leads to an empty page.
  const categories = [...new Set(items.map((r) => r.category_id).filter((id) => id !== "all"))];
  const countFor = (id: ResourceType | "all") =>
    id === "all" ? items.length : items.filter((r) => r.type === id).length;
  const types = TYPES.filter((t) => countFor(t.id) > 0);

  const term = filters.search.trim().toLowerCase();
  const filtered = items
    .filter(
      (resource) =>
        (filters.type === "all" || resource.type === filters.type) &&
        // A resource for "all" commodities applies to every commodity.
        (filters.category === "all" ||
          resource.category_id === filters.category ||
          resource.category_id === "all") &&
        (!filters.from || resource.created_at.slice(0, 10) >= filters.from) &&
        (!filters.to || resource.created_at.slice(0, 10) <= filters.to) &&
        (!term ||
          `${resource.title} ${resource.summary} ${periodOf(resource) ?? ""}`
            .toLowerCase()
            .includes(term)),
    )
    .sort((a, b) =>
      filters.sort === "newest"
        ? b.created_at.localeCompare(a.created_at)
        : a.created_at.localeCompare(b.created_at),
    );
  const panelCount =
    Number(filters.category !== "all") +
    Number(Boolean(filters.from)) +
    Number(Boolean(filters.to));
  const anyFilter = panelCount > 0 || term !== "" || filters.type !== "all";
  const noun = filtered.length === 1 ? "resource" : "resources";

  const panel = (
    <ResourceFiltersPanel
      types={types}
      categories={categories}
      value={filters}
      onChange={update}
      onClear={() => setFilters({ ...defaultFilters, search: filters.search, sort: filters.sort })}
    />
  );

  return (
    <MarketplaceShell>
      <main id="main-content" className="bg-t-soft/25 pb-20">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              Home
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-t-ink">
              Resources
            </span>
          </nav>
          <h1 className="sr-only">Resources</h1>
        </div>

        <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="min-w-0">
            {/* Toolbar: search, sort, type tabs */}
            <div className="rounded-2xl border border-t-border bg-t-surface p-3 shadow-sm sm:p-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-bg px-3.5 focus-within:border-t-primary">
                  <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
                  <input
                    type="search"
                    aria-label="Search resources"
                    placeholder="Search resources by title or week, e.g. “October”…"
                    value={filters.search}
                    onChange={(event) => update({ search: event.target.value })}
                    className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
                  />
                  {filters.search && (
                    <button
                      type="button"
                      onClick={() => update({ search: "" })}
                      aria-label="Clear search"
                      className="rounded-full p-1 text-t-muted hover:bg-t-soft hover:text-t-ink"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-bg px-3 text-sm text-t-muted sm:flex-none">
                    <span className="shrink-0">Sort</span>
                    <select
                      value={filters.sort}
                      onChange={(event) => update({ sort: event.target.value as Filters["sort"] })}
                      className="min-h-11 min-w-0 flex-1 bg-transparent font-medium text-t-ink outline-none"
                    >
                      <option value="newest">Newest posted</option>
                      <option value="oldest">Oldest posted</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => setPanelOpen((open) => !open)}
                    aria-expanded={panelOpen}
                    aria-controls="resource-filters-panel"
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors lg:hidden",
                      panelOpen || panelCount
                        ? "border-t-primary bg-t-primary/10 text-t-primary"
                        : "border-t-border bg-t-bg text-t-ink",
                    )}
                  >
                    <SlidersHorizontal className="size-4" aria-hidden />
                    Filters
                    {panelCount > 0 && (
                      <span className="rounded-full bg-t-primary px-1.5 text-xs text-white">
                        {panelCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div
                role="group"
                aria-label="Filter resources by type"
                className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
              >
                {[{ id: "all" as const, label: "All" }, ...types].map(({ id, label }) => {
                  const selected = filters.type === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update({ type: id })}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                        selected
                          ? "bg-t-ink text-t-surface"
                          : "bg-t-bg text-t-muted hover:bg-t-soft hover:text-t-ink",
                      )}
                    >
                      {label}
                      {!query.isPending && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 text-xs tabular-nums",
                            selected ? "bg-t-surface/20" : "bg-t-surface",
                          )}
                        >
                          {countFor(id)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile filter panel */}
            {panelOpen && (
              <div
                id="resource-filters-panel"
                className="mt-3 rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm lg:hidden"
              >
                {panel}
              </div>
            )}

            <div className="mb-3 mt-5 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-sm text-t-muted" role="status" aria-live="polite">
                {query.isPending ? (
                  "Loading resources…"
                ) : (
                  <>
                    <span className="font-semibold text-t-ink">{filtered.length}</span> {noun} from
                    the past 3 months
                  </>
                )}
              </p>
              {anyFilter && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...defaultFilters, sort: filters.sort })}
                  className="text-sm font-semibold text-t-primary hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>

            {query.error ? (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                Resources could not be loaded.{" "}
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  className="font-semibold underline"
                >
                  Try again
                </button>
              </p>
            ) : query.isPending ? (
              <div role="status" aria-label="Loading resources…" className="flex flex-col gap-4">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="h-40 animate-pulse rounded-2xl border border-t-border/70 bg-t-surface"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-t-soft/70 text-t-primary">
                  <FileBarChart className="size-6" aria-hidden />
                </span>
                <p className="mt-4 text-lg font-semibold text-t-ink">
                  {items.length ? "No resources match" : "No resources yet"}
                </p>
                <p className="mt-1 text-sm text-t-muted">
                  {items.length
                    ? "Try another type or reset your filters."
                    : "New reports and guides are added every night as they are published."}
                </p>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilters({ ...defaultFilters })}
                    className="mt-5 rounded-full border border-t-border px-5 py-2 text-sm font-semibold text-t-ink hover:border-t-primary hover:text-t-primary"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {filtered.map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} />
                ))}
              </div>
            )}
          </div>

          {/* Desktop filter panel */}
          <aside
            aria-label="More filters"
            className="hidden rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm lg:sticky lg:top-24 lg:block"
          >
            {panel}
          </aside>
        </div>
      </main>
    </MarketplaceShell>
  );
}

/** Type, commodity and posted-between, styled like the Events / Tenders "More filters". */
function ResourceFiltersPanel({
  types,
  categories,
  value,
  onChange,
  onClear,
}: {
  types: typeof TYPES;
  categories: string[];
  value: Filters;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
}) {
  const field =
    "mt-1.5 min-h-10 w-full rounded-xl border border-t-border bg-t-bg px-3 text-sm text-t-ink outline-none focus:border-t-primary";
  const label = "text-xs font-semibold text-t-ink";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-t-ink">More filters</p>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-t-muted hover:text-t-primary"
        >
          Clear
        </button>
      </div>
      <label className="block">
        <span className={label}>Type</span>
        <select
          value={value.type}
          onChange={(event) => onChange({ type: event.target.value as Filters["type"] })}
          className={field}
        >
          <option value="all">All types</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={label}>Commodity</span>
        <select
          value={value.category}
          onChange={(event) => onChange({ category: event.target.value })}
          className={field}
        >
          <option value="all">All commodities</option>
          {categories.map((id) => (
            <option key={id} value={id}>
              {categoryName(id)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className={label}>Posted between</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <label className="block text-xs text-t-muted">
            From
            <input
              type="date"
              value={value.from}
              max={value.to || undefined}
              onChange={(event) => onChange({ from: event.target.value })}
              className={cn(field, "mt-1 px-2")}
            />
          </label>
          <label className="block text-xs text-t-muted">
            To
            <input
              type="date"
              value={value.to}
              min={value.from || undefined}
              onChange={(event) => onChange({ to: event.target.value })}
              className={cn(field, "mt-1 px-2")}
            />
          </label>
        </div>
      </fieldset>
    </div>
  );
}

/** The download (or watch / open) button, shared by the card and its details modal. */
function ResourceAction({ resource, size = "sm" }: { resource: Resource; size?: "sm" | "lg" }) {
  if (!resource.link) return null;
  const kind = fileKind(resource.link, resource.type);
  const action =
    resource.type === "Video" ? "Watch video" : kind ? `Download ${kind}` : "Open resource";
  const ActionIcon = resource.type === "Video" ? PlayCircle : kind ? Download : ArrowUpRight;
  return (
    <a
      href={resource.link}
      target="_blank"
      rel="noopener noreferrer"
      // Only this button downloads; the rest of the card opens the details.
      onClick={(event) => event.stopPropagation()}
      className={cn(
        "relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
        size === "lg"
          ? "h-11 bg-t-primary px-5 text-sm text-white hover:bg-t-primary/90"
          : "bg-t-primary/10 px-3.5 py-1.5 text-xs text-t-primary hover:bg-t-primary hover:text-white @lg:text-sm",
      )}
    >
      <ActionIcon className="size-4 shrink-0" aria-hidden />
      {action}
    </a>
  );
}

/**
 * One resource, laid out like an event / tender card. Clicking the card shows its
 * details in a modal; only the Download button downloads the file.
 */
function ResourceCard({ resource }: { resource: Resource }) {
  const [open, setOpen] = useState(false);
  const tile = dateTile(resource.created_at);
  const period = periodOf(resource);
  const summary = cleanText(resource.summary) || cleanText(resource.body);
  const body = cleanText(resource.body);
  const meta = [
    period ? `Week of ${period}` : "",
    resource.category_id !== "all" ? categoryName(resource.category_id) : "",
  ].filter(Boolean);

  return (
    <>
      <article className="group @container relative flex h-full flex-col rounded-2xl border border-t-border/70 bg-t-surface p-4 transition-[border-color,box-shadow] duration-200 focus-within:border-t-primary/40 hover:border-t-primary/40 hover:shadow-md sm:p-5">
        <div className="flex flex-1 items-start gap-4 @lg:gap-5">
          {tile && (
            <div
              className="flex w-16 shrink-0 flex-col items-center overflow-hidden rounded-xl border border-t-border bg-t-surface text-center @lg:w-20"
              aria-hidden
            >
              <span className="w-full bg-t-primary py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                {tile.month}
              </span>
              <span className="pt-1 font-display text-2xl font-bold leading-none text-t-ink @lg:text-3xl">
                {tile.day}
              </span>
              <span className="pb-1.5 pt-0.5 text-[11px] font-medium text-t-muted">
                {tile.weekday}
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 break-words font-display text-base font-semibold leading-snug tracking-tight text-t-ink transition-colors group-hover:text-t-primary @lg:text-lg">
              {/* The title button stretches over the whole card, so any click opens the details. */}
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                title={resource.title}
                className="text-left outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-t-primary"
              >
                {resource.title}
              </button>
            </h2>

            {meta.length > 0 && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-t-primary">
                <CalendarRange className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{meta.join(" · ")}</span>
              </p>
            )}

            {summary && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-t-muted">{summary}</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 border-t border-t-border/50 pt-3">
          <span className="text-xs text-t-muted">
            Posted <time dateTime={resource.created_at}>{formatNewsDate(resource.created_at)}</time>
          </span>
          <ResourceAction resource={resource} />
        </div>
      </article>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="theme-digital max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border-t-border bg-t-surface p-6 text-t-ink sm:p-7">
          <div className="pr-6">
            <DialogTitle className="font-display text-xl font-bold leading-snug text-t-ink">
              {resource.title}
            </DialogTitle>
            <DialogDescription className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-t-muted">
              {meta.length > 0 && (
                <span className="inline-flex items-center gap-1.5 font-medium text-t-primary">
                  <CalendarRange className="size-4" aria-hidden />
                  {meta.join(" · ")}
                </span>
              )}
              <span>
                Posted{" "}
                <time dateTime={resource.created_at}>{formatNewsDate(resource.created_at)}</time>
              </span>
            </DialogDescription>
          </div>
          {(body || summary) && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-t-ink">
              {body || summary}
            </p>
          )}
          <div className="flex justify-end border-t border-t-border/60 pt-4">
            <ResourceAction resource={resource} size="lg" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
