import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type ColumnDef,
  type PaginationState,
  type Row,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type Updater,
  type VisibilityState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
  Rows3,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { pageNumbers } from "@/features/admin/lib/page-numbers";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

declare module "@tanstack/react-table" {
  // Augmenting the library's interface: its type parameters must keep their names.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Right-align numbers and actions. */
    align?: "right";
    /** The column's name in the column menu, when the header is not plain text. */
    label?: string;
    /** Extra classes for this column's header and cells. */
    className?: string;
  }
}

// TanStack columns have different accessor value types within one column array.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AdminColumnDef<TData extends RowData> = ColumnDef<TData, any>;

export type TableTab<T extends string> = { value: T; label: string; count?: number };

type Density = "comfortable" | "compact";

/**
 * Server mode: the page fetches one page of rows already searched, sorted and
 * paged, and the table only shows it and reports changes. `page` counts from 1.
 */
export type ServerTable = {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  query: string;
  onQueryChange: (query: string) => void;
};

const PAGE_SIZES = [8, 10, 20, 50, 100];

/** A select in the table toolbar's style, for filters. */
export const toolbarSelectClass =
  "h-8 min-w-36 rounded-md border border-t-border bg-t-surface px-2.5 pr-7 text-sm text-t-ink outline-none transition-colors hover:border-t-primary/60 focus-visible:border-t-primary focus-visible:ring-2 focus-visible:ring-t-primary/20";

const toolIcon =
  "grid h-8 w-8 place-items-center rounded-md text-t-ink/70 transition-colors hover:bg-t-bg hover:text-t-ink disabled:opacity-40";

export const pageButton =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-sm text-t-ink transition-colors hover:bg-t-bg disabled:pointer-events-none disabled:text-t-muted/50";

const checkboxClass = "h-4 w-4 cursor-pointer rounded accent-[var(--t-primary)]";

/**
 * The admin console's table, in the style of a pro admin table: TanStack Table
 * on shadcn/ui table parts. A toolbar with search and filters on the left and
 * table tools on the right (refresh, export, density, columns, full screen);
 * sortable headers; optional tabs, row selection with bulk actions, and
 * pagination.
 */
export function AdminDataTable<TData extends RowData, TTab extends string = string>({
  ariaLabel,
  columns,
  data,
  emptyMessage,
  getRowId,
  initialSorting,
  minWidth = "640px",
  title,
  search,
  filters,
  actions,
  tabs,
  selectable = false,
  bulkActions,
  itemNoun = "results",
  pageSize,
  columnMenu = false,
  loading = false,
  rowClassName,
  className,
  hiddenColumns,
  onRefresh,
  onExport,
  server,
}: {
  ariaLabel: string;
  columns: AdminColumnDef<TData>[];
  data: TData[];
  emptyMessage?: string;
  getRowId?: (row: TData) => string;
  initialSorting?: SortingState;
  minWidth?: string;
  /** Shown at the left of the toolbar, with the matching row count. */
  title?: string;
  /** Adds a search box; `text` is what a row is searched by. */
  search?: { placeholder: string; text: (row: TData) => string };
  /** Filter controls (e.g. selects) shown in the toolbar. */
  filters?: ReactNode;
  /** Buttons before the table tools at the right of the toolbar. */
  actions?: ReactNode;
  /** Tabs under the toolbar, e.g. All / Active / Inactive with counts. */
  tabs?: { value: TTab; onChange: (value: TTab) => void; items: TableTab<TTab>[] } | undefined;
  /** Adds a checkbox per row and a select-all checkbox. */
  selectable?: boolean;
  /** Shown in a bar while rows are selected; `clear` deselects them. */
  bulkActions?: (selected: TData[], clear: () => void) => ReactNode;
  /** What the rows are, for "1–10 of 240 products". */
  itemNoun?: string;
  /** Paginate at this many rows a page; omit to show every row. */
  pageSize?: number;
  /** Adds the column settings tool. */
  columnMenu?: boolean;
  loading?: boolean;
  rowClassName?: (row: TData) => string | false | undefined;
  className?: string;
  /** Columns hidden until turned on in the column settings. */
  hiddenColumns?: string[];
  /** Adds a refresh tool, e.g. to refetch from the API. */
  onRefresh?: () => void;
  /** Adds a download tool; receives the rows that match search and filters (in server mode, this page's). */
  onExport?: (rows: TData[]) => void;
  /** Search, sort and page on the server instead of in the browser. */
  server?: ServerTable | undefined;
}) {
  const { t, tx } = useLanguage();
  const [localSorting, setLocalSorting] = useState<SortingState>(initialSorting ?? []);
  const [localQuery, setLocalQuery] = useState("");
  const [visibility, setVisibility] = useState<VisibilityState>(() =>
    Object.fromEntries((hiddenColumns ?? []).map((id) => [id, false])),
  );
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [localPagination, setLocalPagination] = useState({
    pageIndex: 0,
    pageSize: pageSize ?? 10,
  });
  // In server mode the page owns search, sorting and paging; the table reports changes.
  const sorting = server ? server.sorting : localSorting;
  const query = server ? server.query : localQuery;
  const setQuery = server ? server.onQueryChange : setLocalQuery;
  const pagination = server
    ? { pageIndex: server.page - 1, pageSize: server.pageSize }
    : localPagination;
  const setSorting = (update: Updater<SortingState>) => {
    const next = typeof update === "function" ? update(sorting) : update;
    if (server) server.onSortingChange(next);
    else setLocalSorting(next);
  };
  const setPagination = (update: Updater<PaginationState>) => {
    const next = typeof update === "function" ? update(pagination) : update;
    if (!server) setLocalPagination(next);
    else if (next.pageSize !== pagination.pageSize) server.onPageSizeChange(next.pageSize);
    else server.onPageChange(next.pageIndex + 1);
  };
  const [density, setDensity] = useState<Density>("comfortable");
  const [fullscreen, setFullscreen] = useState(false);

  // Escape leaves full screen, like a dialog.
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const selectColumn: AdminColumnDef<TData> = {
    id: "select",
    enableSorting: false,
    enableHiding: false,
    meta: { className: "w-12 pr-0" },
    header: ({ table }) => (
      <input
        type="checkbox"
        aria-label={t("adm.selectAllRowsOnThis")}
        checked={table.getIsAllPageRowsSelected()}
        ref={(input) => {
          if (input)
            input.indeterminate =
              table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected();
        }}
        onChange={(event) => table.toggleAllPageRowsSelected(event.target.checked)}
        className={checkboxClass}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        aria-label={t("adm.selectRow")}
        checked={row.getIsSelected()}
        onChange={(event) => row.toggleSelected(event.target.checked)}
        className={checkboxClass}
      />
    ),
  };

  const table = useReactTable({
    data,
    columns: selectable ? [selectColumn, ...columns] : columns,
    state: {
      sorting,
      globalFilter: query,
      columnVisibility: visibility,
      rowSelection: selection,
      ...(pageSize || server ? { pagination } : {}),
    },
    enableRowSelection: selectable,
    onRowSelectionChange: setSelection,
    onSortingChange: setSorting,
    onGlobalFilterChange: setQuery,
    onColumnVisibilityChange: setVisibility,
    ...(pageSize || server
      ? { onPaginationChange: setPagination, getPaginationRowModel: getPaginationRowModel() }
      : {}),
    globalFilterFn: (row: Row<TData>, _id, value: string) =>
      !search || search.text(row.original).toLowerCase().includes(value.trim().toLowerCase()),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(getRowId ? { getRowId } : {}),
    ...(server
      ? {
          manualPagination: true,
          manualSorting: true,
          manualFiltering: true,
          rowCount: server.total,
        }
      : {}),
  });

  const matching = server ? server.total : table.getFilteredRowModel().rows.length;
  const rows = table.getRowModel().rows;
  const leafColumns = table.getVisibleLeafColumns().length;
  const selected = table.getSelectedRowModel().rows.map((row) => row.original);
  const paged = Boolean(pageSize || server);
  const tools = Boolean(onRefresh || onExport || columnMenu || paged);
  const hasToolbar = Boolean(title || search || filters || actions || tools);
  const { pageIndex } = table.getState().pagination;
  const pageCount = Math.max(1, table.getPageCount());
  const first = matching ? pageIndex * pagination.pageSize + 1 : 0;
  const last = paged ? Math.min(matching, (pageIndex + 1) * pagination.pageSize) : matching;
  const sizes = [...new Set([...PAGE_SIZES, pagination.pageSize])].sort((a, b) => a - b);
  const cellPadding = density === "compact" ? "py-2" : "py-3";

  return (
    <TooltipProvider delayDuration={300}>
      <div
        className={cn(
          "overflow-hidden rounded-lg border border-t-border bg-t-surface",
          fullscreen && "fixed inset-3 z-50 flex flex-col shadow-2xl",
          className,
        )}
        {...(fullscreen ? { role: "dialog", "aria-modal": true, "aria-label": tx(ariaLabel) } : {})}
      >
        {hasToolbar && (
          <div className="admin-table-bar flex flex-wrap items-center gap-2 px-4 py-3">
            {title && (
              <h2 className="mr-2 text-[15px] font-semibold text-t-ink" role="status">
                {typeof title === "string" ? tx(title) : title}{" "}
                <span className="font-normal text-t-muted">
                  ({loading ? "…" : formatNumber(matching)})
                </span>
              </h2>
            )}
            {search && (
              <div className="flex h-8 w-full min-w-48 overflow-hidden rounded-md border border-t-border transition-colors focus-within:border-t-primary focus-within:ring-2 focus-within:ring-t-primary/20 hover:border-t-primary/60 sm:w-64">
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={tx(search.placeholder)}
                  aria-label={tx(search.placeholder)}
                  className="min-w-0 flex-1 bg-t-surface px-2.5 text-sm text-t-ink outline-none placeholder:text-t-muted/80"
                />
                {query && (
                  <button
                    type="button"
                    data-compact
                    onClick={() => setQuery("")}
                    aria-label={t("res.clearSearch")}
                    className="grid w-7 place-items-center bg-t-surface text-t-muted hover:text-t-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                )}
                <span
                  aria-hidden
                  className="grid w-8 place-items-center border-l border-t-border bg-t-surface text-t-ink/70"
                >
                  <Search className="h-4 w-4" />
                </span>
              </div>
            )}
            {filters}
            <div className="ml-auto flex items-center gap-1">
              {actions}
              {onRefresh && (
                <Tool label={t("common.refresh")} onClick={onRefresh}>
                  <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
                </Tool>
              )}
              {onExport && (
                <Tool
                  label={t("adm.downloadCsv")}
                  onClick={() =>
                    onExport(table.getSortedRowModel().rows.map((row) => row.original))
                  }
                >
                  <Download className="h-4 w-4" aria-hidden />
                </Tool>
              )}
              {tools && (
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          data-compact
                          aria-label={t("adm.rowDensity")}
                          className={toolIcon}
                        >
                          <Rows3 className="h-4 w-4" aria-hidden />
                        </button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>{t("adm.rowDensity")}</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent
                    align="end"
                    className="theme-digital admin-console w-40 border-t-border bg-t-surface text-t-ink"
                  >
                    <DropdownMenuRadioGroup
                      value={density}
                      onValueChange={(value) => setDensity(value as Density)}
                    >
                      <DropdownMenuRadioItem value="comfortable">{t("adm.comfortable")}</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="compact">{t("adm.compact")}</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {columnMenu && (
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          data-compact
                          aria-label={t("adm.columnSettings")}
                          className={toolIcon}
                        >
                          <Settings2 className="h-4 w-4" aria-hidden />
                        </button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>{t("adm.columnSettings")}</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent
                    align="end"
                    className="theme-digital admin-console w-48 border-t-border bg-t-surface text-t-ink"
                  >
                    <DropdownMenuLabel className="text-xs text-t-muted">
                      {t("adm.showColumns")}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {table
                      .getAllLeafColumns()
                      .filter((column) => column.getCanHide())
                      .map((column) => (
                        <DropdownMenuCheckboxItem
                          key={column.id}
                          checked={column.getIsVisible()}
                          onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
                          onSelect={(event) => event.preventDefault()}
                        >
                          {tx(columnName(column.columnDef, column.id))}
                        </DropdownMenuCheckboxItem>
                      ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {tools && (
                <Tool
                  label={fullscreen ? t("adm.exitFullScreen") : t("adm.fullScreen")}
                  onClick={() => setFullscreen((value) => !value)}
                >
                  {fullscreen ? (
                    <Minimize2 className="h-4 w-4" aria-hidden />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden />
                  )}
                </Tool>
              )}
            </div>
          </div>
        )}

        {tabs && (
          <div
            role="tablist"
            aria-label={t("adm.tableViews", { name: tx(ariaLabel) })}
            className="flex gap-6 border-b border-t-border px-4"
          >
            {tabs.items.map((tab) => {
              const active = tab.value === tabs.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  data-compact
                  aria-selected={active}
                  onClick={() => {
                    // A different tab is a different list: drop the old selection.
                    setSelection({});
                    tabs.onChange(tab.value);
                  }}
                  className={cn(
                    "-mb-px inline-flex items-center gap-1.5 border-b-2 py-2.5 text-sm transition-colors",
                    active
                      ? "border-t-primary font-medium text-t-primary"
                      : "border-transparent text-t-ink/70 hover:text-t-primary",
                  )}
                >
                  {tx(tab.label)}
                  {tab.count !== undefined && (
                    <span className="tabular-nums text-t-muted">
                      ({formatNumber(tab.count)})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {selectable && selected.length > 0 && bulkActions && (
          <div
            role="status"
            className="flex flex-wrap items-center gap-3 border-b border-t-border bg-t-soft px-4 py-2 text-sm text-t-ink"
          >
            <span>
              <span className="font-semibold text-t-primary">{selected.length}</span> selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {bulkActions(selected, () => setSelection({}))}
            </div>
            <button
              type="button"
              data-compact
              onClick={() => setSelection({})}
              className="ml-auto text-sm text-t-primary hover:underline"
            >
              {t("adm.clearSelection")}
            </button>
          </div>
        )}

        <div className={cn(fullscreen && "min-h-0 flex-1 overflow-auto")}>
          <Table aria-label={tx(ariaLabel)} style={{ minWidth }} className="text-left">
            <TableHeader className={cn(fullscreen && "sticky top-0 z-10")}>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="border-t-border bg-t-bg hover:bg-t-bg">
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta;
                    const sorted = header.column.getIsSorted();
                    const sortable = header.column.getCanSort();
                    return (
                      <TableHead
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"
                        }
                        className={cn(
                          "h-11 px-4 text-sm font-semibold text-t-ink",
                          meta?.align === "right" && "text-right",
                          meta?.className,
                        )}
                      >
                        {header.isPlaceholder ? null : sortable ? (
                          <button
                            type="button"
                            data-compact
                            onClick={header.column.getToggleSortingHandler()}
                            className={cn(
                              "inline-flex items-center gap-2 font-semibold text-t-ink",
                              meta?.align === "right" && "flex-row",
                            )}
                            aria-label={t("adm.sortBy", { column: tx(columnName(header.column.columnDef, header.column.id)) })}
                          >
                            {typeof header.column.columnDef.header === "string"
                              ? tx(header.column.columnDef.header)
                              : flexRender(header.column.columnDef.header, header.getContext())}
                            <span className="flex flex-col leading-none" aria-hidden>
                              <ChevronUp
                                className={cn(
                                  "-mb-1 h-3 w-3",
                                  sorted === "asc" ? "text-t-primary" : "text-t-muted/50",
                                )}
                                strokeWidth={3}
                              />
                              <ChevronDown
                                className={cn(
                                  "h-3 w-3",
                                  sorted === "desc" ? "text-t-primary" : "text-t-muted/50",
                                )}
                                strokeWidth={3}
                              />
                            </span>
                          </button>
                        ) : (
                          typeof header.column.columnDef.header === "string" ? (
                            tx(header.column.columnDef.header)
                          ) : (
                            flexRender(header.column.columnDef.header, header.getContext())
                          )
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }, (_, index) => (
                  <TableRow key={index} className="border-t-border hover:bg-transparent">
                    {Array.from({ length: leafColumns }, (_, cell) => (
                      <TableCell key={cell} className={cn("px-4", cellPadding)}>
                        <Skeleton className="h-4 w-full max-w-40" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length ? (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                    className={cn(
                      "group border-t-border transition-colors hover:bg-t-bg/70 data-[state=selected]:bg-t-soft",
                      rowClassName?.(row.original) || undefined,
                    )}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta;
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "px-4 align-middle text-sm text-t-ink",
                            cellPadding,
                            meta?.align === "right" && "text-right tabular-nums",
                            meta?.className,
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={leafColumns}
                    className="px-4 py-14 text-center text-sm text-t-muted"
                  >
                    {query
                      ? t("adm.nothingMatches", { query })
                      : emptyMessage
                        ? tx(emptyMessage)
                        : t("adm.noData")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {paged && !loading && matching > 0 && (
          <div className="admin-table-bar flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-t-border px-4 py-3 text-sm text-t-ink">
            <p className="tabular-nums text-t-ink/80">
              {t("adm.rangeOf", {
                first: formatNumber(first),
                last: formatNumber(last),
                total: formatNumber(matching),
                noun: tx(itemNoun),
              })}
            </p>
            <nav aria-label={t("adm.pagination")} className="flex items-center gap-1">
              <button
                type="button"
                data-compact
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label={t("ml.previousPage")}
                className={pageButton}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              {pageNumbers(pageIndex, pageCount).map((page, index) =>
                page === null ? (
                  <span key={`gap-${index}`} className="px-1 text-t-muted" aria-hidden>
                    •••
                  </span>
                ) : (
                  <button
                    key={page}
                    type="button"
                    data-compact
                    onClick={() => table.setPageIndex(page)}
                    aria-current={page === pageIndex ? "page" : undefined}
                    aria-label={`Page ${page + 1}`}
                    className={cn(
                      pageButton,
                      page === pageIndex &&
                        "border border-t-primary font-medium text-t-primary hover:bg-t-surface",
                    )}
                  >
                    {page + 1}
                  </button>
                ),
              )}
              <button
                type="button"
                data-compact
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label={t("ml.nextPage")}
                className={pageButton}
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </nav>
            <select
              aria-label={t("common.rowsPerPage")}
              value={pagination.pageSize}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
              className={cn(toolbarSelectClass, "min-w-0")}
            >
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

/** An icon button in the table tools, with a tooltip. */
function Tool({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  const { tx } = useLanguage();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-compact
          aria-label={label}
          onClick={onClick}
          className={toolIcon}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{tx(label)}</TooltipContent>
    </Tooltip>
  );
}

function columnName<TData extends RowData>(column: AdminColumnDef<TData>, id: string) {
  if (column.meta?.label) return column.meta.label;
  return typeof column.header === "string" ? column.header : id;
}
