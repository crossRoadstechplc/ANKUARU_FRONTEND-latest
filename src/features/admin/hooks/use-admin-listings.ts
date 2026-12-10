import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SortingState } from "@tanstack/react-table";
import { useState } from "react";

import {
  approveAdminListing,
  createAdminListing,
  deleteAdminListing,
  ADMIN_LISTING_MAX_PAGE,
  fetchAdminListingPage,
  rejectAdminListing,
  updateAdminListingStatus,
  type AdminListing,
  type AdminListingSearch,
  type NewAdminListing,
} from "@/features/admin/api/admin.api";
import type { ServerTable } from "@/features/admin/components/tables/admin-data-table";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

/** A table's column ids, as the API's sort keys; other columns cannot be sorted. */
const SORT_KEYS: Record<string, string> = {
  created_at: "created",
  postedAt: "created",
  product: "product",
  commodity: "commodity",
  intent: "intent",
  trader: "trader",
  price: "price",
  status: "status",
  views: "views",
};
/** The most rows a CSV export collects: 50 pages of the API's largest page. */
const EXPORT_MAX_PAGES = 50;

type Filters = Pick<AdminListingSearch, "intent" | "status" | "category">;

/**
 * A staff listing table paged on the server: owns the search, sort and page, and
 * fetches only the page on show. Changing a filter, the search or the sort goes
 * back to page 1.
 */
export function useAdminListingTable(
  filters: Filters,
  { pageSize = 20, sortedBy = "created_at" }: { pageSize?: number; sortedBy?: string } = {},
) {
  const [query, setQuery] = useState("");
  const q = useDebouncedValue(query.trim(), 300);
  const [size, setSize] = useState(pageSize);
  const [sorting, setSorting] = useState<SortingState>([{ id: sortedBy, desc: true }]);
  const sort = sorting[0];
  const search: AdminListingSearch = {
    ...filters,
    q: q || undefined,
    sort: sort ? SORT_KEYS[sort.id] : undefined,
    dir: sort ? (sort.desc ? "desc" : "asc") : undefined,
    page_size: size,
  };
  // The page belongs to one search; a new search starts on page 1 without an effect.
  const searchKey = JSON.stringify(search);
  const [paging, setPaging] = useState({ key: searchKey, page: 1 });
  const page = paging.key === searchKey ? paging.page : 1;
  const goTo = (next: number) => setPaging({ key: searchKey, page: next });

  const result = useQuery({
    queryKey: queryKeys.admin.listingSearch({ ...search, page }),
    queryFn: () => fetchAdminListingPage({ ...search, page }),
    placeholderData: keepPreviousData,
    refetchInterval: useLiveInterval(60_000),
  });

  const server: ServerTable = {
    total: result.data?.total ?? 0,
    page,
    pageSize: size,
    onPageChange: goTo,
    onPageSizeChange: (next) => {
      setSize(next);
      goTo(1);
    },
    sorting,
    onSortingChange: (next) => {
      setSorting(next.filter((item) => item.id in SORT_KEYS).slice(0, 1));
      goTo(1);
    },
    query,
    onQueryChange: setQuery,
  };

  /** Every listing matching the search (up to the export limit), for a CSV download. */
  const fetchAllMatching = async (): Promise<AdminListing[]> => {
    const all: AdminListing[] = [];
    for (let next = 1; next <= EXPORT_MAX_PAGES; next += 1) {
      const chunk = await fetchAdminListingPage({
        ...search,
        page: next,
        page_size: ADMIN_LISTING_MAX_PAGE,
      });
      all.push(...chunk.items);
      if (all.length >= chunk.total || chunk.items.length === 0) break;
    }
    return all;
  };

  return { ...result, rows: result.data?.items ?? [], server, fetchAllMatching };
}

/**
 * Listing actions for staff. Each refreshes every admin query, so tables,
 * the overview and the menu badges show the new state.
 */
export function useAdminListingActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
  return {
    approve: useMutation({
      mutationFn: (id: string) => approveAdminListing(id),
      onSuccess: refresh,
    }),
    reject: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) =>
        rejectAdminListing(id, reason),
      onSuccess: refresh,
    }),
    /** Close, reopen or flag a listing; review decisions use approve and reject. */
    setStatus: useMutation({
      mutationFn: ({ id, status }: { id: string; status: "Active" | "Closed" | "Flagged" }) =>
        updateAdminListingStatus(id, status),
      onSuccess: refresh,
    }),
    create: useMutation({
      mutationFn: (input: NewAdminListing) => createAdminListing(input),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deleteAdminListing(id), onSuccess: refresh }),
  };
}
