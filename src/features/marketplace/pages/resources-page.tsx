import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BookOpen,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  FileText,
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
  type PublicResource,
  type Resource,
  type ResourceType,
} from "@/features/admin/api/content.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import {
  RequestAccessButton,
  ResourceProvider,
} from "@/features/marketplace/components/resources/resource-access";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { formatNewsDate } from "@/features/marketplace/data/news";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";
import { translate } from "@/shared/i18n/translate";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { categoryLabel } from "@/features/marketplace/lib/commodity-labels";
import type { CategoryId } from "@/features/marketplace/types/commodity";

const TYPES: { id: ResourceType; label: MessageKey; icon: LucideIcon }[] = [
  { id: "Report", label: "res.type.Report", icon: FileBarChart },
  { id: "Guide", label: "res.type.Guide", icon: BookOpen },
  { id: "Regulation", label: "res.type.Regulation", icon: Scale },
  { id: "Video", label: "res.type.Video", icon: PlayCircle },
];
const TYPE_ICON = Object.fromEntries(TYPES.map((type) => [type.id, type.icon])) as Record<
  ResourceType,
  LucideIcon
>;

const categoryName = (id: string) =>
  id === "all"
    ? translate("res.allCommodities")
    : CATEGORIES.some((category) => category.id === id)
      ? categoryLabel(id as CategoryId)
      : id;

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
function fileKind(link: string, type: ResourceType): MessageKey | "" {
  if (type === "Video") return "res.kind.Video";
  let path = link;
  try {
    path = decodeURIComponent(new URL(link).pathname);
  } catch {
    /* keep the raw link */
  }
  const extension = /\.([a-z0-9]{2,5})$/i.exec(path)?.[1]?.toLowerCase();
  if (extension === "xlsx" || extension === "xls" || extension === "csv") return "res.kind.Excel";
  if (extension === "pdf") return "res.kind.PDF";
  if (extension === "doc" || extension === "docx") return "res.kind.Word";
  if (extension === "ppt" || extension === "pptx") return "res.kind.Slides";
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
  const { t, tp } = useLanguage();
  const { user } = useSession();
  // Restricted documents open per trader, so each account has its own copy.
  const query = useQuery({
    queryKey: queryKeys.content.resourcesFor(user?.id ?? null),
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
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="pb-20">
        <div className="page-container flex flex-wrap items-center justify-between gap-3 pt-6">
          <nav aria-label={t("crumb.label")} className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              {t("nav.home")}
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-t-ink">
              {t("nav.resources")}
            </span>
          </nav>
          <h1 className="sr-only">{t("nav.resources")}</h1>
        </div>

        <div className="page-container grid gap-6 pt-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="min-w-0">
            {/* Toolbar: search, sort, type tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-surface px-3.5 focus-within:border-t-primary">
                <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
                <input
                  type="search"
                  aria-label={t("res.search")}
                  placeholder={t("common.searchPlaceholder")}
                  value={filters.search}
                  onChange={(event) => update({ search: event.target.value })}
                  className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => update({ search: "" })}
                    aria-label={t("res.clearSearch")}
                    className="rounded-full p-1 text-t-muted hover:bg-t-soft hover:text-t-ink"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
              <label className="flex items-center gap-1.5 rounded-xl border border-t-border bg-t-surface px-3.5 text-sm text-t-muted">
                <span className="shrink-0">{t("res.sort")}</span>
                <select
                  value={filters.sort}
                  onChange={(event) => update({ sort: event.target.value as Filters["sort"] })}
                  className="min-h-11 bg-transparent font-medium text-t-ink outline-none"
                >
                  <option value="newest">{t("res.newest")}</option>
                  <option value="oldest">{t("res.oldest")}</option>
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
                    : "border-t-border bg-t-surface text-t-ink",
                )}
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                {t("common.filters")}
                {panelCount > 0 && (
                  <span className="rounded-full bg-t-primary px-1.5 text-xs text-white">
                    {panelCount}
                  </span>
                )}
              </button>
            </div>

            <div
              role="group"
              aria-label={t("res.filterByType")}
              className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5"
            >
              {[{ id: "all" as const, label: "common.all" as MessageKey }, ...types].map(({ id, label }) => {
                const selected = filters.type === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ type: id })}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      selected
                        ? "bg-t-ink text-t-surface"
                        : "border border-t-border bg-t-surface text-t-muted hover:bg-t-soft hover:text-t-ink",
                    )}
                  >
                    {t(label)}
                    {!query.isPending && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[11px] tabular-nums",
                          selected ? "bg-t-surface/20" : "bg-t-soft",
                        )}
                      >
                        {countFor(id)}
                      </span>
                    )}
                  </button>
                );
              })}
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
                  t("res.loading")
                ) : (
                  tp("res.count", filtered.length)
                )}
              </p>
              {anyFilter && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...defaultFilters, sort: filters.sort })}
                  className="text-sm font-semibold text-t-primary hover:underline"
                >
                  {t("res.resetFilters")}
                </button>
              )}
            </div>

            {query.error ? (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {t("res.failed")}{" "}
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  className="font-semibold underline"
                >
                  {t("common.retry")}
                </button>
              </p>
            ) : query.isPending ? (
              <div role="status" aria-label={t("res.loading")} className="flex flex-col gap-4">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="h-40 animate-pulse rounded-2xl border border-t-border/70 bg-t-surface"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyHint
                icon={FileBarChart}
                title={t(items.length ? "res.noneMatch" : "res.noneYet")}
                description={t(items.length ? "res.noneMatchHint" : "res.noneYetHint")}
                action={
                  items.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setFilters({ ...defaultFilters })}
                      className="rounded-full border border-t-border px-5 py-2 text-sm font-semibold text-t-ink hover:border-t-primary hover:text-t-primary"
                    >
                      {t("res.resetFilters")}
                    </button>
                  ) : undefined
                }
              />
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
            aria-label={t("res.moreFilters")}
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
  const { t } = useLanguage();
  const field =
    "mt-1.5 min-h-10 w-full rounded-xl border border-t-border bg-t-bg px-3 text-sm text-t-ink outline-none focus:border-t-primary";
  const label = "text-xs font-semibold text-t-ink";
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-t-ink">{t("res.moreFilters")}</p>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-t-muted hover:text-t-primary"
        >
          {t("common.clear")}
        </button>
      </div>
      <label className="block">
        <span className={label}>{t("common.type")}</span>
        <select
          value={value.type}
          onChange={(event) => onChange({ type: event.target.value as Filters["type"] })}
          className={field}
        >
          <option value="all">{t("res.allTypes")}</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {t(type.label)}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={label}>{t("res.commodity")}</span>
        <select
          value={value.category}
          onChange={(event) => onChange({ category: event.target.value })}
          className={field}
        >
          <option value="all">{t("res.allCommodities")}</option>
          {categories.map((id) => (
            <option key={id} value={id}>
              {categoryName(id)}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className={label}>{t("res.postedBetween")}</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <label className="block text-xs text-t-muted">
            {t("common.from")}
            <input
              type="date"
              value={value.from}
              max={value.to || undefined}
              onChange={(event) => onChange({ from: event.target.value })}
              className={cn(field, "mt-1 px-2")}
            />
          </label>
          <label className="block text-xs text-t-muted">
            {t("common.to")}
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

/**
 * The resource's action: a request for access, since nothing downloads without
 * an admin's approval; once approved, a button that opens it.
 */
function ResourceAction({
  resource,
  size = "sm",
}: {
  resource: PublicResource;
  size?: "sm" | "lg";
}) {
  const { t } = useLanguage();
  if (resource.locked || !resource.link) {
    return resource.locked ? <RequestAccessButton resource={resource} size={size} /> : null;
  }
  const kind = fileKind(resource.link, resource.type);
  const action = resource.type === "Video" ? t("res.watchVideo") : t("res.openResource");
  const ActionIcon = resource.type === "Video" ? PlayCircle : kind ? FileText : ArrowUpRight;
  return (
    <a
      href={resource.link}
      target="_blank"
      rel="noopener noreferrer"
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

/** The period and commodity line shown under a resource's title. */
function resourceMeta(resource: Resource) {
  const period = periodOf(resource);
  return [
    period ? translate("res.weekOf", { period }) : "",
    resource.category_id !== "all" ? categoryName(resource.category_id) : "",
  ].filter(Boolean);
}

/** One resource, laid out like an event / tender card; it opens the resource's own page. */
function ResourceCard({ resource }: { resource: PublicResource }) {
  const { t } = useLanguage();
  const TypeIcon = TYPE_ICON[resource.type];
  const summary = cleanText(resource.summary) || cleanText(resource.body);
  const meta = resourceMeta(resource);

  return (
    <article className="group @container relative flex h-full flex-col rounded-2xl border border-t-border/70 bg-t-surface p-4 transition-[border-color,box-shadow] duration-200 focus-within:border-t-primary/40 hover:border-t-primary/40 hover:shadow-md sm:p-5">
      <div className="flex flex-1 items-start gap-4 @lg:gap-5">
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-t-border bg-t-soft text-t-primary @lg:size-14"
          aria-hidden
        >
          <TypeIcon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 break-words font-display text-base font-semibold leading-snug tracking-tight text-t-ink transition-colors group-hover:text-t-primary @lg:text-lg">
            {/* The title link stretches over the whole card, so any click opens the details. */}
            <Link
              to="/resources/$resourceId"
              params={{ resourceId: resource.id }}
              title={resource.title}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-t-primary"
            >
              {resource.title}
            </Link>
          </h2>

          <ResourceProvider resource={resource} />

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
          <time dateTime={resource.created_at}>
            {t("res.posted", { date: formatNewsDate(resource.created_at) })}
          </time>
        </span>
        <span className="relative z-10 inline-flex items-center gap-1 text-xs font-semibold text-t-primary @lg:text-sm">
          {t("res.viewDetails")}
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </div>
    </article>
  );
}

/** One resource in full: what it is, who provides it, and how to get it. */
export function ResourceDetailPage({ resourceId }: { resourceId: string }) {
  const { t } = useLanguage();
  const { user } = useSession();
  const query = useQuery({
    queryKey: queryKeys.content.resourcesFor(user?.id ?? null),
    queryFn: fetchPublicResources,
    staleTime: 60_000,
  });
  const resource = query.data?.find((item) => item.id === resourceId);

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="pb-20">
        <div className="page-container pt-6">
          <nav aria-label={t("crumb.label")} className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              {t("nav.home")}
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <Link to="/resources" className="hover:text-t-primary">
              {t("nav.resources")}
            </Link>
            {resource && (
              <>
                <ChevronRight className="h-4 w-4" aria-hidden />
                <span aria-current="page" className="truncate text-t-ink">
                  {resource.title}
                </span>
              </>
            )}
          </nav>
        </div>

        <div className="page-container pt-4">
          {query.isPending ? (
            <div role="status" aria-label={t("res.loading")} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="h-80 animate-pulse rounded-2xl border border-t-border/70 bg-t-surface" />
              <div className="h-48 animate-pulse rounded-2xl border border-t-border/70 bg-t-surface" />
            </div>
          ) : query.error ? (
            <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {t("res.failed")}{" "}
              <button type="button" onClick={() => void query.refetch()} className="font-semibold underline">
                {t("common.retry")}
              </button>
            </p>
          ) : !resource ? (
            <EmptyHint
              icon={FileBarChart}
              title={t("res.notFound")}
              description={t("res.notFoundHint")}
              action={
                <Link
                  to="/resources"
                  className="rounded-full border border-t-border px-5 py-2 text-sm font-semibold text-t-ink hover:border-t-primary hover:text-t-primary"
                >
                  {t("res.backToResources")}
                </Link>
              }
            />
          ) : (
            <ResourceDetail resource={resource} />
          )}
        </div>
      </main>
    </MarketplaceShell>
  );
}

function ResourceDetail({ resource }: { resource: PublicResource }) {
  const { t } = useLanguage();
  const TypeIcon = TYPE_ICON[resource.type];
  const summary = cleanText(resource.summary);
  const body = cleanText(resource.body);
  const meta = resourceMeta(resource);
  const kind = resource.link ? fileKind(resource.link, resource.type) : "";
  const period = periodOf(resource);
  const details = [
    [t("common.type"), t(TYPES.find((type) => type.id === resource.type)?.label ?? "res.allTypes")],
    [t("res.commodity"), categoryName(resource.category_id)],
    [t("res.period"), period],
    [t("res.provider"), resource.provider],
    [t("res.format"), kind ? t(kind) : null],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <article className="min-w-0 rounded-2xl border border-t-border/70 bg-t-surface p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <div
            className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-t-border bg-t-soft text-t-primary"
            aria-hidden
          >
            <TypeIcon className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-2xl font-bold leading-tight text-t-ink sm:text-3xl">
              {resource.title}
            </h1>
            <ResourceProvider resource={resource} />
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-t-muted">
              {meta.length > 0 && (
                <span className="inline-flex items-center gap-1.5 font-medium text-t-primary">
                  <CalendarRange className="size-4" aria-hidden />
                  {meta.join(" · ")}
                </span>
              )}
              <time dateTime={resource.created_at}>
                {t("res.posted", { date: formatNewsDate(resource.created_at) })}
              </time>
            </p>
          </div>
        </div>

        {(summary || body) && (
          <section aria-labelledby="resource-about" className="mt-6 border-t border-t-border/60 pt-5">
            <h2 id="resource-about" className="font-display text-base font-bold text-t-ink">
              {t("res.about")}
            </h2>
            {summary && (
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-t-ink">{summary}</p>
            )}
            {body && body !== summary && (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-t-ink/90">{body}</p>
            )}
          </section>
        )}
      </article>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <section
          aria-labelledby="resource-access"
          className="rounded-2xl border border-t-border/70 bg-t-surface p-5"
        >
          <h2 id="resource-access" className="font-display text-base font-bold text-t-ink">
            {t("res.getIt")}
          </h2>
          <p className="mt-2 text-sm text-t-muted">
            {!resource.locked
              ? t("res.approvedText")
              : resource.access_status === "Pending"
                ? t("res.pendingText")
                : resource.access_status === "Rejected"
                  ? t("res.declined")
                  : t("res.onRequest")}
          </p>
          <div className="mt-4">
            <ResourceAction resource={resource} size="lg" />
          </div>
        </section>

        <section
          aria-labelledby="resource-details"
          className="rounded-2xl border border-t-border/70 bg-t-surface p-5"
        >
          <h2 id="resource-details" className="font-display text-base font-bold text-t-ink">
            {t("res.details")}
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-t-muted">{label}</dt>
                <dd className="text-right font-medium text-t-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Link
          to="/resources"
          className="inline-flex items-center gap-1 text-sm font-semibold text-t-primary hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {t("res.backToResources")}
        </Link>
      </aside>
    </div>
  );
}
