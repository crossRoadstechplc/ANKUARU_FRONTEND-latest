import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useState } from "react";

import {
  fetchAdminInteractions,
  type InteractionEvent,
  type InteractionKind,
} from "@/features/admin/api/admin.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost } from "@/features/admin/components/page/buttons";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import { FormAlert } from "@/features/auth/components/form-alert";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";
import { dateFormat, translate } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

const KINDS: { value: InteractionKind | "all"; label: string }[] = [
  { value: "all", label: "All interactions" },
  { value: "contacted", label: "Contacts" },
  { value: "status_changed", label: "Status changes" },
];

const when = dateFormat({ dateStyle: "medium", timeStyle: "short" });

function TraderCell({
  id,
  name,
  phone,
}: {
  id: string | null;
  name: string | null;
  phone: string | null;
}) {
  const { t } = useLanguage();
  if (!id) return <span className="text-t-muted">—</span>;
  return (
    <div className="min-w-0">
      <Link
        to="/admin/users/$userId"
        params={{ userId: id }}
        className="block truncate font-medium text-t-ink hover:text-t-primary hover:underline"
      >
        {name ?? t("adm.unknownTrader")}
      </Link>
      {phone && <p className="truncate font-mono text-xs text-t-muted">{phone}</p>}
    </div>
  );
}

function describe(event: InteractionEvent) {
  if (event.kind === "contacted") {
    return event.listing_intent === "buy" ? translate("adm.offeredToSupply") : translate("adm.inquiredToBuy");
  }
  return `${event.by_staff ? translate("adm.staffChangedStatus") : translate("adm.changedStatus")}: ${event.from_status ?? "—"} → ${event.to_status}`;
}

const column = createColumnHelper<InteractionEvent>();
const columns = [
  column.accessor("created_at", {
    header: "When",
    cell: (info) => (
      <span className="whitespace-nowrap text-t-muted">
        {when.format(new Date(info.getValue()))}
      </span>
    ),
  }),
  column.accessor((event) => event.actor_name ?? event.actor_id, {
    id: "from",
    header: "From",
    cell: ({ row: { original: event } }) =>
      event.by_staff ? (
        <span className="text-t-muted">{translate("adm.staff")}</span>
      ) : (
        <TraderCell id={event.actor_id} name={event.actor_name} phone={event.actor_phone} />
      ),
  }),
  column.display({
    id: "arrow",
    header: "",
    cell: () => <ArrowRight className="h-4 w-4 text-t-muted" aria-hidden />,
  }),
  column.accessor((event) => event.counterpart_name ?? "", {
    id: "to",
    header: "To",
    cell: ({ row: { original: event } }) =>
      event.by_staff ? (
        <span className="text-xs text-t-muted">
          {event.buyer_name ?? translate("common.buyer")} · {event.seller_name ?? translate("common.seller")}
        </span>
      ) : (
        <TraderCell
          id={event.counterpart_id}
          name={event.counterpart_name}
          phone={event.counterpart_phone}
        />
      ),
  }),
  column.accessor((event) => describe(event), {
    id: "what",
    header: "What",
    cell: (info) => <span className="text-t-ink">{info.getValue<string>()}</span>,
  }),
  column.accessor("listing_reference", {
    header: "Listing",
    cell: ({ row: { original: event } }) => (
      <div className="min-w-0 max-w-[14rem]">
        <p className="truncate text-t-ink">{event.listing_product}</p>
        <p className="truncate font-mono text-xs text-t-muted">
          {event.listing_reference} ·{" "}
          {event.listing_intent === "buy" ? translate("dash.buyRequest") : translate("dash.sellOffer")}
        </p>
      </div>
    ),
  }),
  column.accessor("current_status", {
    header: "Now",
    cell: (info) => (
      <span
        className={cn(
          "rounded-full px-2.5 py-1 text-xs font-bold",
          info.getValue() === "New"
            ? "bg-t-primary/10 text-t-primary"
            : info.getValue() === "Responded"
              ? "bg-t-cta/15 text-t-cta"
              : "bg-t-success/15 text-t-success",
        )}
      >
        {info.getValue()}
      </span>
    ),
  }),
];

/**
 * Every trader-to-trader interaction, newest first: who contacted whom about
 * which listing, and each status change afterwards. Message text stays private.
 */
export function AdminInteractionsPage() {
  const { t } = useLanguage();
  const [kind, setKind] = useState<InteractionKind | "all">("all");
  const log = useInfiniteQuery({
    queryKey: queryKeys.admin.interactions({ kind }),
    queryFn: ({ pageParam }) => fetchAdminInteractions({ kind }, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  const events = log.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <AdminPageHeader title={t("ptitle.interactions")} />

      {log.error && (
        <div className="mb-4">
          <FormAlert message={`Interactions could not be loaded: ${log.error.message}`} />
        </div>
      )}
      <AdminDataTable
        ariaLabel="Trader interactions"
        title={t("adm.interactions")}
        itemNoun="interactions"
        columns={columns}
        data={events}
        getRowId={(event) => event.id}
        loading={log.isPending}
        onRefresh={() => void log.refetch()}
        emptyMessage={t("adm.noTraderHasContactedAnother")}
        search={{
          placeholder: "Search traders, phones or listings",
          text: (event) =>
            [
              event.actor_name,
              event.actor_phone,
              event.counterpart_name,
              event.counterpart_phone,
              event.buyer_name,
              event.seller_name,
              event.listing_reference,
              event.listing_product,
              describe(event),
            ]
              .filter(Boolean)
              .join(" "),
        }}
        filters={
          <select
            aria-label={t("adm.interactionType")}
            value={kind}
            onChange={(event) => setKind(event.target.value as InteractionKind | "all")}
            className={toolbarSelectClass}
          >
            {KINDS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        }
      />
      {log.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void log.fetchNextPage()}
            disabled={log.isFetchingNextPage}
            className={cn(btnGhost, "h-10 border border-t-border px-4 text-sm text-t-ink")}
          >
            {log.isFetchingNextPage && (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            )}
            {t("adm.loadOlderInteractions")}
          </button>
        </div>
      )}
    </>
  );
}
