import { createColumnHelper } from "@tanstack/react-table";
import { ExternalLink, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  GROUP_LABELS,
  OFFICIAL_GROUPS,
  PRICE_GROUPS,
  type ConsumerPrice,
  type PriceKind,
} from "@/features/admin/api/consumer-prices.api";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { btnGhost } from "@/features/admin/components/page/buttons";
import { FormDialog, FormDialogActions } from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
  type AdminColumnDef,
} from "@/features/admin/components/tables/admin-data-table";
import { IconAction, RowActions, StatusDot } from "@/features/admin/components/tables/table-cells";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import {
  usePriceHistory,
  usePriceLocations,
  usePriceMutations,
} from "@/features/admin/hooks/use-consumer-prices";
import { FormAlert } from "@/features/auth/components/form-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { dateFormat } from "@/shared/i18n/translate";
import { cn } from "@/shared/lib/utils";

import { addisToday, etb, isHttps, parseMoney, UNIT_LABELS } from "./price-format";

const when = dateFormat({ dateStyle: "medium", timeStyle: "short" });
const column = createColumnHelper<ConsumerPrice>();

/** Every recorded consumer price, newest day first, with correction and removal. */
export function PriceHistoryPanel() {
  const [locationId, setLocationId] = useState("all");
  const [group, setGroup] = useState("all");
  const locations = usePriceLocations();
  const history = usePriceHistory({ location_id: locationId, group });
  const { remove } = usePriceMutations();
  const [editing, setEditing] = useState<ConsumerPrice | null>(null);
  const [removing, setRemoving] = useState<ConsumerPrice | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const rows = history.data?.pages.flatMap((page) => page.items) ?? [];

  const columns: AdminColumnDef<ConsumerPrice>[] = [
    column.accessor("observed_on", {
      header: "Date",
      cell: (info) => <span className="whitespace-nowrap tabular-nums">{info.getValue()}</span>,
    }),
    column.accessor("item_name", {
      header: "Item",
      cell: ({ row: { original: r } }) => (
        <div className="min-w-[9rem]">
          <p className="font-medium text-t-ink">{r.item_name}</p>
          <p className="text-xs text-t-muted">
            {GROUP_LABELS[r.group_id]} · per {UNIT_LABELS[r.unit]}
          </p>
        </div>
      ),
    }),
    column.accessor("location_name", { header: "Place" }),
    column.accessor("price", {
      header: "Price",
      meta: { align: "right" },
      cell: ({ row: { original: r } }) => (
        <div className="text-right">
          <p className="whitespace-nowrap font-medium tabular-nums">{etb(r.price)}</p>
          {(r.price_low !== null || r.price_high !== null) && (
            <p className="whitespace-nowrap text-xs tabular-nums text-t-muted">
              {r.price_low !== null ? etb(r.price_low) : "…"} –{" "}
              {r.price_high !== null ? etb(r.price_high) : "…"}
            </p>
          )}
        </div>
      ),
    }),
    column.accessor("kind", {
      header: "Type",
      cell: (info) => (
        <StatusDot
          status={info.getValue() === "official" ? "Official" : "Observed"}
          tone={info.getValue() === "official" ? "info" : "neutral"}
        />
      ),
    }),
    column.accessor("source_name", {
      header: "Source",
      cell: ({ row: { original: r } }) =>
        r.source_url ? (
          <a
            href={r.source_url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex max-w-[14rem] items-center gap-1 truncate text-t-primary hover:underline"
          >
            <span className="truncate">{r.source_name}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
          </a>
        ) : (
          <span className="block max-w-[14rem] truncate">{r.source_name}</span>
        ),
    }),
    column.accessor("updated_at", {
      header: "Last change",
      cell: (info) => (
        <span className="whitespace-nowrap text-t-muted">
          {when.format(new Date(info.getValue()))}
        </span>
      ),
    }),
    column.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      meta: { align: "right", label: "Actions" },
      cell: ({ row: { original: r } }) => (
        <RowActions>
          <IconAction
            label={`Correct ${r.item_name} in ${r.location_name} on ${r.observed_on}`}
            title="Correct"
            icon={Pencil}
            onClick={() => setEditing(r)}
          />
          <IconAction
            label={`Remove ${r.item_name} in ${r.location_name} on ${r.observed_on}`}
            title="Remove"
            icon={Trash2}
            tone="danger"
            onClick={() => setRemoving(r)}
          />
        </RowActions>
      ),
    }),
  ];

  return (
    <>
      <Notice>{notice}</Notice>
      {(history.error || actionError) && (
        <div className="mb-4">
          <FormAlert
            message={
              history.error ? `Prices could not be loaded: ${history.error.message}` : actionError
            }
          />
        </div>
      )}
      <AdminDataTable
        ariaLabel="Consumer price history"
        title="Price history"
        itemNoun="prices"
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        loading={history.isPending}
        minWidth="980px"
        onRefresh={() => void history.refetch()}
        onExport={(items) =>
          downloadCsv(
            "consumer-prices",
            [
              "Date",
              "Item",
              "Group",
              "Unit",
              "Place",
              "Type",
              "Price ETB",
              "Low",
              "High",
              "Source",
              "Link",
              "Note",
            ],
            items.map((r) => [
              r.observed_on,
              r.item_name,
              r.group_id,
              r.unit,
              r.location_name,
              r.kind,
              r.price,
              r.price_low ?? "",
              r.price_high ?? "",
              r.source_name,
              r.source_url ?? "",
              r.note ?? "",
            ]),
          )
        }
        emptyMessage={
          locationId === "all" && group === "all"
            ? "No prices recorded yet."
            : "No prices match these filters."
        }
        search={{
          placeholder: "Search items, places or sources",
          text: (r) => `${r.item_name} ${r.location_name} ${r.source_name} ${r.observed_on}`,
        }}
        filters={
          <>
            <select
              aria-label="Place"
              value={locationId}
              onChange={(event) => setLocationId(event.target.value)}
              className={toolbarSelectClass}
            >
              <option value="all">Every place</option>
              {(locations.data ?? []).map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Group"
              value={group}
              onChange={(event) => setGroup(event.target.value)}
              className={toolbarSelectClass}
            >
              <option value="all">Every group</option>
              {PRICE_GROUPS.map((value) => (
                <option key={value} value={value}>
                  {GROUP_LABELS[value]}
                </option>
              ))}
            </select>
          </>
        }
      />
      {history.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void history.fetchNextPage()}
            disabled={history.isFetchingNextPage}
            className={cn(btnGhost, "h-10 border border-t-border px-4 text-sm text-t-ink")}
          >
            {history.isFetchingNextPage && (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            )}
            Load older prices
          </button>
        </div>
      )}

      {editing && (
        <EditPriceDialog
          price={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            setActionError("");
            setNotice(
              `Corrected ${saved.item_name} in ${saved.location_name} on ${saved.observed_on}.`,
            );
          }}
        />
      )}

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent className="theme-digital admin-console">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {removing?.item_name} in {removing?.location_name} on {removing?.observed_on}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from the public price board. The activity log keeps a record of what it
              was.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!removing) return;
                const target = removing;
                remove.mutate(target.id, {
                  onSuccess: () => {
                    setActionError("");
                    setNotice(
                      `Removed ${target.item_name} in ${target.location_name} on ${target.observed_on}.`,
                    );
                  },
                  onError: (failure) => setActionError(failure.message),
                });
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Correct one price: its amounts, date, type, source and note. */
function EditPriceDialog({
  price,
  onClose,
  onSaved,
}: {
  price: ConsumerPrice;
  onClose: () => void;
  onSaved: (price: ConsumerPrice) => void;
}) {
  const { update } = usePriceMutations();
  const text = (value: number | null) => (value === null ? "" : String(value));
  const [amount, setAmount] = useState(String(price.price));
  const [low, setLow] = useState(text(price.price_low));
  const [high, setHigh] = useState(text(price.price_high));
  const [date, setDate] = useState(price.observed_on);
  const [kind, setKind] = useState<PriceKind>(price.kind);
  const [sourceName, setSourceName] = useState(price.source_name);
  const [sourceUrl, setSourceUrl] = useState(price.source_url ?? "");
  const [note, setNote] = useState(price.note ?? "");
  const [error, setError] = useState("");
  const officialAllowed = OFFICIAL_GROUPS.includes(price.group_id);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = parseMoney(amount);
    const lowValue = kind === "observed" ? parseMoney(low) : null;
    const highValue = kind === "observed" ? parseMoney(high) : null;
    if (value === null || value === "invalid" || lowValue === "invalid" || highValue === "invalid")
      return setError("Prices must be numbers above 0 with at most 2 decimals.");
    if (lowValue !== null && lowValue > value) return setError("The low price is above the price.");
    if (highValue !== null && highValue < value)
      return setError("The high price is below the price.");
    if (sourceName.trim().length < 2) return setError("Name the source.");
    if (sourceUrl.trim() && !isHttps(sourceUrl))
      return setError("The source link must start with https://.");
    update.mutate(
      {
        id: price.id,
        change: {
          price: value,
          price_low: lowValue,
          price_high: highValue,
          kind,
          observed_on: date,
          source_name: sourceName.trim(),
          source_url: sourceUrl.trim() || null,
          note: note.trim() || null,
        },
      },
      { onSuccess: onSaved, onError: (failure) => setError(failure.message) },
    );
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Correct ${price.item_name}`}
      description={`${price.location_name} · ETB per ${UNIT_LABELS[price.unit]}. The activity log keeps the old value.`}
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <Field label="Price (ETB)">
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Low">
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                disabled={kind === "official"}
                value={low}
                onChange={(e) => setLow(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="High">
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                disabled={kind === "official"}
                value={high}
                onChange={(e) => setHigh(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Price date">
            {(id) => (
              <input
                id={id}
                type="date"
                max={addisToday()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Type">
            {(id) => (
              <select
                id={id}
                value={kind}
                onChange={(e) => setKind(e.target.value as PriceKind)}
                className={inputClass}
              >
                {(officialAllowed || kind === "official") && (
                  <option value="official">Official</option>
                )}
                <option value="observed">Observed</option>
              </select>
            )}
          </Field>
        </div>
        <Field label="Source">
          {(id) => (
            <input
              id={id}
              maxLength={120}
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Source link (optional)">
          {(id) => (
            <input
              id={id}
              type="url"
              placeholder="https://"
              maxLength={500}
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Note (optional)" hint="Shown with the price, up to 280 characters.">
          {(id, hint) => (
            <input
              id={id}
              aria-describedby={hint}
              maxLength={280}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        {error && <FormAlert message={error} />}
        <FormDialogActions
          submitLabel={update.isPending ? "Saving…" : "Save correction"}
          onCancel={onClose}
        />
      </form>
    </FormDialog>
  );
}
