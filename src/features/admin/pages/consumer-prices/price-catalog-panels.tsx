import { createColumnHelper } from "@tanstack/react-table";
import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import {
  GROUP_LABELS,
  PRICE_GROUPS,
  PRICE_UNITS,
  type ItemInput,
  type LocationInput,
  type PriceGroup,
  type PriceItem,
  type PriceLocation,
  type PriceUnit,
} from "@/features/admin/api/consumer-prices.api";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { btnPrimary } from "@/features/admin/components/page/buttons";
import { FormDialog, FormDialogActions } from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
  type AdminColumnDef,
} from "@/features/admin/components/tables/admin-data-table";
import { IconAction, RowActions, StatusDot } from "@/features/admin/components/tables/table-cells";
import {
  useCatalogMutations,
  usePriceItems,
  usePriceLocations,
} from "@/features/admin/hooks/use-consumer-prices";
import { FormAlert } from "@/features/auth/components/form-alert";

import { ItemPhotoField } from "./item-photo-field";
import { cn } from "@/shared/lib/utils";

import { UNIT_LABELS } from "./price-format";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(btnPrimary, "h-8")}>
      <Plus className="h-4 w-4" aria-hidden /> {label}
    </button>
  );
}

/** A name and, under it, its Amharic, Afaan Oromoo and Tigrinya versions (missing ones flagged). */
function Names({
  row,
}: {
  row: { name: string; name_am: string | null; name_om: string | null; name_ti: string | null };
}) {
  const missing = [
    !row.name_am && "Amharic",
    !row.name_om && "Afaan Oromoo",
    !row.name_ti && "Tigrinya",
  ].filter(Boolean);
  return (
    <div className="min-w-0">
      <p className="font-medium text-t-ink">{row.name}</p>
      <p className="truncate text-xs text-t-muted">
        {[row.name_am, row.name_om, row.name_ti].filter(Boolean).join(" · ")}
      </p>
      {missing.length > 0 && <p className="text-xs text-amber-700">No {missing.join(", ")} name</p>}
    </div>
  );
}

/** The four name fields shared by items and places. */
function NameFields({
  values,
  onChange,
}: {
  values: { name: string; name_am: string; name_om: string; name_ti: string };
  onChange: (field: "name" | "name_am" | "name_om" | "name_ti", value: string) => void;
}) {
  const fields: ["name" | "name_am" | "name_om" | "name_ti", string][] = [
    ["name", "Name (English)"],
    ["name_am", "Amharic"],
    ["name_om", "Afaan Oromoo"],
    ["name_ti", "Tigrinya"],
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {fields.map(([field, label]) => (
        <Field key={field} label={label}>
          {(id) => (
            <input
              id={id}
              maxLength={80}
              value={values[field]}
              onChange={(e) => onChange(field, e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
      ))}
    </div>
  );
}

function ActiveBox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex items-start gap-2 text-sm text-t-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--t-primary)]"
      />
      <span>{children}</span>
    </label>
  );
}

const blank = (value: string) => value.trim() || null;

// ---- Items -----------------------------------------------------------------

const itemColumn = createColumnHelper<PriceItem>();

/** The items the board can show: names in four languages, unit, order and whether shown. */
export function PriceItemsPanel() {
  const items = usePriceItems();
  const { updateItem } = useCatalogMutations();
  const [group, setGroup] = useState("all");
  const [editing, setEditing] = useState<PriceItem | "new" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  // Groups in the board's order (fuel, food, …), then each group's own order.
  const rows = (items.data ?? [])
    .filter((item) => group === "all" || item.group_id === group)
    .sort(
      (a, b) =>
        PRICE_GROUPS.indexOf(a.group_id) - PRICE_GROUPS.indexOf(b.group_id) ||
        a.sort_order - b.sort_order,
    );

  const toggle = (item: PriceItem) =>
    updateItem.mutate(
      { id: item.id, input: { active: !item.active } },
      {
        onSuccess: () => {
          setError("");
          setNotice(
            item.active
              ? `${item.name} is hidden from the board.`
              : `${item.name} is shown on the board.`,
          );
        },
        onError: (failure) => setError(failure.message),
      },
    );

  const columns: AdminColumnDef<PriceItem>[] = [
    itemColumn.accessor("name", {
      header: "Item",
      cell: ({ row }) => <Names row={row.original} />,
    }),
    itemColumn.accessor("group_id", {
      header: "Group",
      cell: (info) => GROUP_LABELS[info.getValue() as PriceGroup],
    }),
    itemColumn.accessor("unit", {
      header: "Unit",
      cell: ({ row: { original: r } }) =>
        `${r.unit_size ? `${r.unit_size} ` : ""}${UNIT_LABELS[r.unit]}`,
    }),
    itemColumn.accessor("price_count", { header: "Prices", meta: { align: "right" } }),
    itemColumn.accessor("latest_on", {
      header: "Newest price",
      cell: (info) => <span className="tabular-nums text-t-muted">{info.getValue() ?? "—"}</span>,
    }),
    itemColumn.accessor("sort_order", { header: "Order", meta: { align: "right" } }),
    itemColumn.accessor("active", {
      header: "Status",
      cell: (info) => (
        <StatusDot
          status={info.getValue() ? "Shown" : "Hidden"}
          tone={info.getValue() ? "good" : "neutral"}
        />
      ),
    }),
    itemColumn.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      meta: { align: "right", label: "Actions" },
      cell: ({ row: { original: r } }) => (
        <RowActions>
          <IconAction
            label={`Edit ${r.name}`}
            title="Edit"
            icon={Pencil}
            onClick={() => setEditing(r)}
          />
          <IconAction
            label={r.active ? `Hide ${r.name} from the board` : `Show ${r.name} on the board`}
            title={r.active ? "Hide" : "Show"}
            icon={r.active ? EyeOff : Eye}
            onClick={() => toggle(r)}
          />
        </RowActions>
      ),
    }),
  ];

  return (
    <>
      <Notice>{notice}</Notice>
      {(items.error || error) && (
        <div className="mb-4">
          <FormAlert
            message={items.error ? `Items could not be loaded: ${items.error.message}` : error}
          />
        </div>
      )}
      <AdminDataTable
        ariaLabel="Consumer price items"
        title="Items"
        itemNoun="items"
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        loading={items.isPending}
        minWidth="860px"
        onRefresh={() => void items.refetch()}
        search={{
          placeholder: "Search items",
          text: (r) => `${r.name} ${r.name_am ?? ""} ${r.name_om ?? ""} ${r.name_ti ?? ""} ${r.id}`,
        }}
        actions={<AddButton label="Add item" onClick={() => setEditing("new")} />}
        filters={
          <select
            aria-label="Group"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className={toolbarSelectClass}
          >
            <option value="all">Every group</option>
            {PRICE_GROUPS.map((value) => (
              <option key={value} value={value}>
                {GROUP_LABELS[value]}
              </option>
            ))}
          </select>
        }
      />
      {editing && (
        <ItemDialog
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            setEditing(null);
            setError("");
            setNotice(created ? `Added ${saved.name}.` : `Saved ${saved.name}.`);
          }}
        />
      )}
    </>
  );
}

function ItemDialog({
  item,
  onClose,
  onSaved,
}: {
  item: PriceItem | null;
  onClose: () => void;
  onSaved: (item: PriceItem, created: boolean) => void;
}) {
  const { createItem, updateItem } = useCatalogMutations();
  const [id, setId] = useState("");
  const [group, setGroup] = useState<PriceGroup>(item?.group_id ?? "food");
  const [unit, setUnit] = useState<PriceUnit>(item?.unit ?? "kg");
  const [unitSize, setUnitSize] = useState(item?.unit_size ? String(item.unit_size) : "");
  const [names, setNames] = useState({
    name: item?.name ?? "",
    name_am: item?.name_am ?? "",
    name_om: item?.name_om ?? "",
    name_ti: item?.name_ti ?? "",
  });
  const [note, setNote] = useState(item?.note ?? "");
  const [photo, setPhoto] = useState(item?.image_url ?? "");
  const [order, setOrder] = useState(String(item?.sort_order ?? 0));
  const [active, setActive] = useState(item?.active ?? true);
  const [error, setError] = useState("");
  const pending = createItem.isPending || updateItem.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (names.name.trim().length < 2) return setError("Give the item an English name.");
    if (!item && id.trim() && !SLUG.test(id.trim()))
      return setError("The id uses lowercase letters, numbers and dashes.");
    const size = unitSize.trim() ? Number(unitSize) : null;
    if (size !== null && !(size > 0)) return setError("The unit size must be a number above 0.");
    if (!/^\d+$/.test(order.trim())) return setError("The order is a whole number.");
    if (photo.trim() && !/^(https?:\/\/\S+|\/[A-Za-z0-9][\w./-]*)$/.test(photo.trim()))
      return setError("The photo link must start with https:// or be a site path like /consumer-prices/teff.webp.");
    const input: ItemInput = {
      name: names.name.trim(),
      name_am: blank(names.name_am),
      name_om: blank(names.name_om),
      name_ti: blank(names.name_ti),
      group_id: group,
      unit,
      unit_size: size,
      note: blank(note),
      image_url: blank(photo),
      active,
      sort_order: Number(order),
    };
    const done = { onError: (failure: Error) => setError(failure.message) };
    if (item)
      updateItem.mutate(
        { id: item.id, input },
        { ...done, onSuccess: (saved) => onSaved(saved, false) },
      );
    else
      createItem.mutate(id.trim() ? ({ ...input, id: id.trim() } as ItemInput) : input, {
        ...done,
        onSuccess: (saved) => onSaved(saved, true),
      });
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={item ? `Edit ${item.name}` : "Add an item"}
      description={
        item ? `Id: ${item.id}` : "Prices are entered on the Enter prices tab once the item exists."
      }
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <NameFields
          values={names}
          onChange={(field, value) => setNames((current) => ({ ...current, [field]: value }))}
        />
        <div className="grid grid-cols-3 gap-2">
          <Field label="Group">
            {(fieldId) => (
              <select
                id={fieldId}
                value={group}
                onChange={(e) => setGroup(e.target.value as PriceGroup)}
                className={inputClass}
              >
                {PRICE_GROUPS.map((value) => (
                  <option key={value} value={value}>
                    {GROUP_LABELS[value]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Unit">
            {(fieldId) => (
              <select
                id={fieldId}
                value={unit}
                onChange={(e) => setUnit(e.target.value as PriceUnit)}
                className={inputClass}
              >
                {PRICE_UNITS.map((value) => (
                  <option key={value} value={value}>
                    {UNIT_LABELS[value]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Unit size" hint="e.g. 12.5 for a 12.5 kg cylinder">
            {(fieldId, hint) => (
              <input
                id={fieldId}
                aria-describedby={hint}
                inputMode="decimal"
                value={unitSize}
                onChange={(e) => setUnitSize(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
        </div>
        <Field label="Note (optional)" hint="Shown on the board, e.g. “Price at the pump”.">
          {(fieldId, hint) => (
            <input
              id={fieldId}
              aria-describedby={hint}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <ItemPhotoField value={photo} onChange={setPhoto} />
        <div className="grid grid-cols-2 gap-2">
          {!item && (
            <Field label="Id (optional)" hint="Made from the group and name when empty.">
              {(fieldId, hint) => (
                <input
                  id={fieldId}
                  aria-describedby={hint}
                  maxLength={60}
                  placeholder="food-teff-white"
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
          )}
          <Field label="Order in its group" hint="Lower numbers come first.">
            {(fieldId, hint) => (
              <input
                id={fieldId}
                aria-describedby={hint}
                inputMode="numeric"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
        </div>
        <ActiveBox checked={active} onChange={setActive}>
          Show on the public price board
        </ActiveBox>
        {error && <FormAlert message={error} />}
        <FormDialogActions
          submitLabel={pending ? "Saving…" : item ? "Save item" : "Add item"}
          onCancel={onClose}
        />
      </form>
    </FormDialog>
  );
}

// ---- Places ----------------------------------------------------------------

const placeColumn = createColumnHelper<PriceLocation>();

/** Where prices apply: the whole country and the cities. */
export function PriceLocationsPanel() {
  const locations = usePriceLocations();
  const { updateLocation } = useCatalogMutations();
  const [editing, setEditing] = useState<PriceLocation | "new" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const toggle = (place: PriceLocation) =>
    updateLocation.mutate(
      { id: place.id, input: { active: !place.active } },
      {
        onSuccess: () => {
          setError("");
          setNotice(
            place.active
              ? `${place.name} is hidden from the board.`
              : `${place.name} is shown on the board.`,
          );
        },
        onError: (failure) => setError(failure.message),
      },
    );

  const columns: AdminColumnDef<PriceLocation>[] = [
    placeColumn.accessor("name", {
      header: "Place",
      cell: ({ row: { original: r } }) => (
        <div className="flex items-start gap-2">
          <Names row={r} />
          {r.national && (
            <span className="rounded-full bg-t-primary/10 px-2 py-0.5 text-[11px] font-semibold text-t-primary">
              Whole country
            </span>
          )}
        </div>
      ),
    }),
    placeColumn.accessor("price_count", { header: "Prices", meta: { align: "right" } }),
    placeColumn.accessor("sort_order", { header: "Order", meta: { align: "right" } }),
    placeColumn.accessor("active", {
      header: "Status",
      cell: (info) => (
        <StatusDot
          status={info.getValue() ? "Shown" : "Hidden"}
          tone={info.getValue() ? "good" : "neutral"}
        />
      ),
    }),
    placeColumn.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      meta: { align: "right", label: "Actions" },
      cell: ({ row: { original: r } }) => (
        <RowActions>
          <IconAction
            label={`Edit ${r.name}`}
            title="Edit"
            icon={Pencil}
            onClick={() => setEditing(r)}
          />
          <IconAction
            label={r.active ? `Hide ${r.name} from the board` : `Show ${r.name} on the board`}
            title={r.active ? "Hide" : "Show"}
            icon={r.active ? EyeOff : Eye}
            onClick={() => toggle(r)}
          />
        </RowActions>
      ),
    }),
  ];

  return (
    <>
      <Notice>{notice}</Notice>
      {(locations.error || error) && (
        <div className="mb-4">
          <FormAlert
            message={
              locations.error ? `Places could not be loaded: ${locations.error.message}` : error
            }
          />
        </div>
      )}
      <AdminDataTable
        ariaLabel="Consumer price places"
        title="Places"
        itemNoun="places"
        columns={columns}
        data={locations.data ?? []}
        getRowId={(row) => row.id}
        loading={locations.isPending}
        onRefresh={() => void locations.refetch()}
        search={{
          placeholder: "Search places",
          text: (r) => `${r.name} ${r.name_am ?? ""} ${r.name_om ?? ""} ${r.name_ti ?? ""}`,
        }}
        actions={<AddButton label="Add place" onClick={() => setEditing("new")} />}
      />
      {editing && (
        <PlaceDialog
          place={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved, created) => {
            setEditing(null);
            setError("");
            setNotice(created ? `Added ${saved.name}.` : `Saved ${saved.name}.`);
          }}
        />
      )}
    </>
  );
}

function PlaceDialog({
  place,
  onClose,
  onSaved,
}: {
  place: PriceLocation | null;
  onClose: () => void;
  onSaved: (place: PriceLocation, created: boolean) => void;
}) {
  const { createLocation, updateLocation } = useCatalogMutations();
  const [id, setId] = useState("");
  const [names, setNames] = useState({
    name: place?.name ?? "",
    name_am: place?.name_am ?? "",
    name_om: place?.name_om ?? "",
    name_ti: place?.name_ti ?? "",
  });
  const [order, setOrder] = useState(String(place?.sort_order ?? 0));
  const [national, setNational] = useState(place?.national ?? false);
  const [active, setActive] = useState(place?.active ?? true);
  const [error, setError] = useState("");
  const pending = createLocation.isPending || updateLocation.isPending;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (names.name.trim().length < 2) return setError("Give the place an English name.");
    if (!place && id.trim() && !SLUG.test(id.trim()))
      return setError("The id uses lowercase letters, numbers and dashes.");
    if (!/^\d+$/.test(order.trim())) return setError("The order is a whole number.");
    const input: LocationInput = {
      name: names.name.trim(),
      name_am: blank(names.name_am),
      name_om: blank(names.name_om),
      name_ti: blank(names.name_ti),
      national,
      active,
      sort_order: Number(order),
    };
    const done = { onError: (failure: Error) => setError(failure.message) };
    if (place)
      updateLocation.mutate(
        { id: place.id, input },
        { ...done, onSuccess: (saved) => onSaved(saved, false) },
      );
    else
      createLocation.mutate(id.trim() ? ({ ...input, id: id.trim() } as LocationInput) : input, {
        ...done,
        onSuccess: (saved) => onSaved(saved, true),
      });
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={place ? `Edit ${place.name}` : "Add a place"}
      {...(place ? { description: `Id: ${place.id}` } : {})}
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <NameFields
          values={names}
          onChange={(field, value) => setNames((current) => ({ ...current, [field]: value }))}
        />
        <div className="grid grid-cols-2 gap-2">
          {!place && (
            <Field label="Id (optional)" hint="Made from the name when empty.">
              {(fieldId, hint) => (
                <input
                  id={fieldId}
                  aria-describedby={hint}
                  maxLength={60}
                  placeholder="bishoftu"
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
          )}
          <Field label="Order" hint="Lower numbers come first.">
            {(fieldId, hint) => (
              <input
                id={fieldId}
                aria-describedby={hint}
                inputMode="numeric"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
        </div>
        <ActiveBox checked={national} onChange={setNational}>
          Stands for the whole country (only one place can). Cities without their own price show
          this one.
        </ActiveBox>
        <ActiveBox checked={active} onChange={setActive}>
          Show on the public price board
        </ActiveBox>
        {error && <FormAlert message={error} />}
        <FormDialogActions
          submitLabel={pending ? "Saving…" : place ? "Save place" : "Add place"}
          onCancel={onClose}
        />
      </form>
    </FormDialog>
  );
}
