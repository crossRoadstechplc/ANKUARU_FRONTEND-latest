import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import {
  fetchAdminDeals,
  type AdminOffer,
  type AdminOrder,
  type AdminQuotation,
  type DealKind,
  type DealRow,
} from "@/features/admin/api/negotiation.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost } from "@/features/admin/components/page/buttons";
import {
  AdminDataTable,
  toolbarSelectClass,
  type AdminColumnDef,
} from "@/features/admin/components/tables/admin-data-table";
import { StatusDot, type Tone } from "@/features/admin/components/tables/table-cells";
import { FormAlert } from "@/features/auth/components/form-alert";
import { queryKeys } from "@/shared/api/query-keys";
import { dateFormat } from "@/shared/i18n/translate";
import { cn } from "@/shared/lib/utils";

const when = dateFormat({ dateStyle: "medium", timeStyle: "short" });
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const money = (amount: string, currency: string) =>
  `${currency} ${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const quantity = (value: string, unit: string) => `${number.format(Number(value))} ${unit}`;

const STATUSES: Record<DealKind, string[]> = {
  quotations: [
    "submitted",
    "shortlisted",
    "negotiating",
    "accepted",
    "declined",
    "withdrawn",
    "expired",
    "unsuccessful",
  ],
  offers: ["open", "accepted", "declined", "countered", "withdrawn", "expired", "unsuccessful"],
  orders: [
    "confirmed",
    "preparing",
    "ready_for_dispatch",
    "in_transit",
    "delivered",
    "completed",
    "cancelled",
    "disputed",
  ],
};

const TONE: Record<string, Tone> = {
  submitted: "info",
  open: "info",
  shortlisted: "warn",
  negotiating: "warn",
  confirmed: "info",
  preparing: "warn",
  ready_for_dispatch: "warn",
  in_transit: "warn",
  delivered: "good",
  accepted: "good",
  completed: "good",
  declined: "bad",
  cancelled: "bad",
  disputed: "bad",
};

const label = (status: string) => status.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());

function Status({ status }: { status: string }) {
  return <StatusDot status={label(status)} tone={TONE[status] ?? "neutral"} />;
}

function Trader({ id, name, note }: { id: string; name: string | null; note?: string }) {
  return (
    <div className="min-w-0">
      <Link
        to="/admin/users/$userId"
        params={{ userId: id }}
        className="block truncate font-medium text-t-ink hover:text-t-primary hover:underline"
      >
        {name ?? "Unknown trader"}
      </Link>
      {note && <p className="text-xs text-t-muted">{note}</p>}
    </div>
  );
}

function Listing({ row }: { row: { listing_product: string; listing_reference: string } }) {
  return (
    <div className="min-w-0 max-w-[14rem]">
      <p className="truncate text-t-ink">{row.listing_product}</p>
      <p className="truncate font-mono text-xs text-t-muted">{row.listing_reference}</p>
    </div>
  );
}

const time = (value: string | null) => (
  <span className="whitespace-nowrap text-t-muted">
    {value ? when.format(new Date(value)) : "—"}
  </span>
);

const q = createColumnHelper<AdminQuotation>();
const quotationColumns: AdminColumnDef<AdminQuotation>[] = [
  q.accessor("created_at", { header: "Submitted", cell: (info) => time(info.getValue()) }),
  q.accessor("listing_reference", {
    header: "Buy request",
    cell: ({ row }) => <Listing row={row.original} />,
  }),
  q.accessor((row) => row.seller_name ?? "", {
    id: "seller",
    header: "Seller",
    cell: ({ row }) => <Trader id={row.original.seller_id} name={row.original.seller_name} />,
  }),
  q.accessor((row) => row.buyer_name ?? "", {
    id: "buyer",
    header: "Buyer",
    cell: ({ row }) => <Trader id={row.original.buyer_id} name={row.original.buyer_name} />,
  }),
  q.accessor("price_per_unit", {
    header: "Price",
    cell: ({ row: { original: r } }) => (
      <span className="whitespace-nowrap tabular-nums">
        {money(r.price_per_unit, r.currency)} / {r.unit}
      </span>
    ),
  }),
  q.accessor("quantity", {
    header: "Quantity",
    cell: ({ row: { original: r } }) => (
      <span className="whitespace-nowrap tabular-nums">{quantity(r.quantity, r.unit)}</span>
    ),
  }),
  q.accessor("valid_until", { header: "Valid until", cell: (info) => time(info.getValue()) }),
  q.accessor("status", {
    header: "Status",
    cell: ({ row: { original: r } }) => (
      <span className="inline-flex items-center gap-1.5">
        <Status status={r.status} />
        {r.version > 1 && <span className="text-xs text-t-muted">v{r.version}</span>}
      </span>
    ),
  }),
];

const o = createColumnHelper<AdminOffer>();
const offerColumns: AdminColumnDef<AdminOffer>[] = [
  o.accessor("created_at", { header: "Made", cell: (info) => time(info.getValue()) }),
  o.accessor("listing_reference", {
    header: "Listing",
    cell: ({ row }) => <Listing row={row.original} />,
  }),
  o.accessor((row) => row.from_name ?? "", {
    id: "from",
    header: "From",
    cell: ({ row }) => <Trader id={row.original.from_id} name={row.original.from_name} />,
  }),
  o.accessor((row) => row.to_name ?? "", {
    id: "to",
    header: "To",
    cell: ({ row }) => <Trader id={row.original.to_id} name={row.original.to_name} />,
  }),
  o.accessor("price_per_unit", {
    header: "Price",
    cell: ({ row: { original: r } }) => (
      <span className="whitespace-nowrap tabular-nums">
        {money(r.price_per_unit, r.currency)} / {r.unit}
      </span>
    ),
  }),
  o.accessor("quantity", {
    header: "Quantity",
    cell: ({ row: { original: r } }) => (
      <span className="whitespace-nowrap tabular-nums">{quantity(r.quantity, r.unit)}</span>
    ),
  }),
  o.accessor("valid_until", { header: "Valid until", cell: (info) => time(info.getValue()) }),
  o.accessor("status", { header: "Status", cell: (info) => <Status status={info.getValue()} /> }),
];

const d = createColumnHelper<AdminOrder>();
const orderColumns: AdminColumnDef<AdminOrder>[] = [
  d.accessor("reference", {
    header: "Order",
    cell: ({ row: { original: r } }) => (
      <div>
        <p className="font-mono text-xs text-t-ink">{r.reference}</p>
        <p className="text-xs text-t-muted">{when.format(new Date(r.created_at))}</p>
      </div>
    ),
  }),
  d.accessor("listing_reference", {
    header: "Listing",
    cell: ({ row }) => <Listing row={row.original} />,
  }),
  d.accessor((row) => row.seller_name ?? "", {
    id: "seller",
    header: "Seller",
    cell: ({ row }) => <Trader id={row.original.seller_id} name={row.original.seller_name} />,
  }),
  d.accessor((row) => row.buyer_name ?? "", {
    id: "buyer",
    header: "Buyer",
    cell: ({ row }) => <Trader id={row.original.buyer_id} name={row.original.buyer_name} />,
  }),
  d.accessor("quantity", {
    header: "Quantity",
    cell: ({ row: { original: r } }) => (
      <span className="whitespace-nowrap tabular-nums">{quantity(r.quantity, r.unit)}</span>
    ),
  }),
  d.accessor("total_amount", {
    header: "Total",
    cell: ({ row: { original: r } }) => (
      <span className="whitespace-nowrap font-medium tabular-nums">
        {money(r.total_amount, r.currency)}
      </span>
    ),
  }),
  d.accessor("status", { header: "Status", cell: (info) => <Status status={info.getValue()} /> }),
  d.accessor("updated_at", { header: "Last update", cell: (info) => time(info.getValue()) }),
];

const COLUMNS: { [K in DealKind]: AdminColumnDef<DealRow[K]>[] } = {
  quotations: quotationColumns,
  offers: offerColumns,
  orders: orderColumns,
};

const TABS: { value: DealKind; label: string }[] = [
  { value: "quotations", label: "Quotations" },
  { value: "offers", label: "Offers" },
  { value: "orders", label: "Orders" },
];

function searchText(row: DealRow[DealKind]) {
  const parts: (string | null | undefined)[] = [
    row.listing_reference,
    row.listing_product,
    row.status,
  ];
  if ("reference" in row) parts.push(row.reference);
  if ("buyer_name" in row) parts.push(row.buyer_name, row.seller_name);
  if ("from_name" in row) parts.push(row.from_name, row.to_name);
  return parts.filter(Boolean).join(" ");
}

/**
 * Every quotation, offer and order on the marketplace, newest first, with
 * both traders. Message text and contact details stay private.
 */
export function AdminDealsPage({ tab, onTab }: { tab: DealKind; onTab: (tab: DealKind) => void }) {
  const [status, setStatus] = useState("all");
  const changeTab = (next: DealKind) => {
    setStatus("all");
    onTab(next);
  };
  const list = useInfiniteQuery({
    queryKey: queryKeys.admin.deals(tab, { status }),
    queryFn: ({ pageParam }) => fetchAdminDeals(tab, { status, q: "" }, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  const rows = (list.data?.pages.flatMap((page) => page.items) ?? []) as DealRow[DealKind][];
  const noun = TABS.find((item) => item.value === tab)!.label.toLowerCase();

  return (
    <>
      <AdminPageHeader title="Quotations and orders" />
      {list.error && (
        <div className="mb-4">
          <FormAlert message={`The ${noun} could not be loaded: ${list.error.message}`} />
        </div>
      )}
      <AdminDataTable<DealRow[DealKind], DealKind>
        ariaLabel={`All ${noun}`}
        title={TABS.find((item) => item.value === tab)!.label}
        itemNoun={noun}
        columns={COLUMNS[tab] as AdminColumnDef<DealRow[DealKind]>[]}
        data={rows}
        getRowId={(row) => row.id}
        loading={list.isPending}
        onRefresh={() => void list.refetch()}
        emptyMessage={status === "all" ? `No ${noun} yet.` : `No ${noun} with this status.`}
        tabs={{ value: tab, onChange: changeTab, items: TABS }}
        search={{ placeholder: "Search traders, listings or references", text: searchText }}
        filters={
          <select
            aria-label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={toolbarSelectClass}
          >
            <option value="all">Every status</option>
            {STATUSES[tab].map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        }
      />
      {list.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void list.fetchNextPage()}
            disabled={list.isFetchingNextPage}
            className={cn(btnGhost, "h-10 border border-t-border px-4 text-sm text-t-ink")}
          >
            {list.isFetchingNextPage && (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            )}
            Load older {noun}
          </button>
        </div>
      )}
    </>
  );
}
