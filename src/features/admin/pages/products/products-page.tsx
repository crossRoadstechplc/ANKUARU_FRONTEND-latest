import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { PRODUCT_UNITS, type ProductUnit } from "@/features/admin/api/catalog.api";
import { formatDay } from "@/features/admin/components/charts/charts";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import {
  FormDialog,
  FormDialogActions,
  NewButton,
} from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import {
  AvatarCell,
  Chip,
  EditButton,
  RowActions,
  RowMenu,
  StatusDot,
} from "@/features/admin/components/tables/table-cells";
import { bulkButtonClass, downloadCsv } from "@/features/admin/components/tables/table-utils";
import {
  useProductMutations,
  useStaffCatalog,
  type StaffProduct,
} from "@/features/admin/hooks/use-catalog";
import { FormAlert } from "@/features/auth/components/form-alert";

type ProductTab = "all" | "active" | "inactive";
const column = createColumnHelper<StaffProduct>();

type Values = {
  categoryId: string;
  name: string;
  nameAm: string;
  unit: ProductUnit;
  description: string;
};
const EMPTY: Values = { categoryId: "", name: "", nameAm: "", unit: "Quintal", description: "" };

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";

/** Products traders can list, per commodity, from the catalog API. */
export function ProductsPage() {
  const catalog = useStaffCatalog();
  const { create, update, remove } = useProductMutations();
  const [values, setValues] = useState<Values>(EMPTY);
  const [editing, setEditing] = useState<StaffProduct | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Values | "form", string | undefined>>>(
    {},
  );
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [tab, setTab] = useState<ProductTab>("all");

  const { categories, products } = catalog;
  const inCommodity = products.filter(
    (product) => filter === "all" || product.category_id === filter,
  );
  const shown = inCommodity.filter(
    (product) => tab === "all" || product.active === (tab === "active"),
  );
  const saving = create.isPending || update.isPending;

  /** Marks products active or inactive, one request each; reports how many changed. */
  const setActive = async (list: StaffProduct[], active: boolean) => {
    setNotice("");
    setActionError("");
    const changing = list.filter((product) => product.active !== active);
    const results = await Promise.allSettled(
      changing.map((product) => update.mutateAsync({ id: product.id, change: { active } })),
    );
    const failed = results.filter((result) => result.status === "rejected");
    if (failed.length)
      setActionError(
        `${failed.length} of ${changing.length} could not be changed: ${errorText((failed[0] as PromiseRejectedResult).reason)}`,
      );
    const done = changing.length - failed.length;
    if (done)
      setNotice(
        done === 1
          ? `${changing[0]!.name} marked ${active ? "active" : "inactive"}${active ? "" : ": traders can no longer pick it"}.`
          : `${done} products marked ${active ? "active" : "inactive"}.`,
      );
  };

  const deleteProduct = (product: StaffProduct) => {
    setNotice("");
    setActionError("");
    remove.mutate(product.id, {
      onSuccess: () => setNotice(`${product.name} deleted.`),
      onError: (error) => setActionError(errorText(error)),
    });
  };

  const exportCsv = (list: StaffProduct[]) =>
    downloadCsv(
      "products",
      ["Product", "Amharic name", "Commodity", "Trading unit", "Listings", "Status", "Created"],
      list.map((product) => [
        product.name,
        product.name_am ?? "",
        product.category_name,
        product.unit,
        product.listing_count ?? 0,
        product.active ? "Active" : "Inactive",
        product.created_at?.slice(0, 10) ?? "",
      ]),
    );

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const startNew = () => {
    setEditing(null);
    setValues({ ...EMPTY, categoryId: filter === "all" ? "" : filter });
    setErrors({});
    setNotice("");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setErrors({});
  };

  const startEdit = (product: StaffProduct) => {
    setEditing(product);
    setValues({
      categoryId: product.category_id,
      name: product.name,
      nameAm: product.name_am ?? "",
      unit: product.unit,
      description: product.description,
    });
    setErrors({});
    setNotice("");
    setFormOpen(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems: typeof errors = {};
    if (!values.categoryId) problems.categoryId = "Choose a commodity.";
    const name = values.name.trim();
    if (name.length < 2) problems.name = "Enter a name of at least 2 characters.";
    else if (
      products.some(
        (product) =>
          product.id !== editing?.id &&
          product.category_id === values.categoryId &&
          product.name.toLowerCase() === name.toLowerCase(),
      )
    )
      problems.name = "This commodity already has a product with that name.";
    setErrors(problems);
    if (Object.keys(problems).length) return;

    const fields = {
      name,
      name_am: values.nameAm.trim() || null,
      unit: values.unit,
      description: values.description.trim(),
    };
    const category = categories.find((item) => item.id === values.categoryId);
    const onError = (error: Error) => setErrors({ form: errorText(error) });
    if (editing) {
      update.mutate(
        { id: editing.id, change: fields },
        {
          onSuccess: () => {
            setNotice(`${name} updated.`);
            closeForm();
          },
          onError,
        },
      );
    } else {
      create.mutate(
        { category_id: values.categoryId, ...fields },
        {
          onSuccess: () => {
            setNotice(`${name} added to ${category?.name ?? "the catalog"}.`);
            closeForm();
          },
          onError,
        },
      );
    }
  };

  const columns = [
    column.accessor("name", {
      header: "Product",
      enableHiding: false,
      cell: ({ row: { original: product } }) => (
        <AvatarCell name={product.name} sub={product.name_am ?? undefined} subLang="am" />
      ),
    }),
    column.accessor("category_name", {
      id: "commodity",
      header: "Commodity",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    column.accessor("unit", { header: "Trading unit" }),
    column.accessor((product) => product.listing_count ?? 0, {
      id: "listings",
      header: "Listings",
      meta: { align: "right" },
      cell: (info) => (
        <Link to="/admin/offers" title="View offers" className="text-t-primary hover:underline">
          {info.getValue<number>()}
        </Link>
      ),
    }),
    column.accessor("active", {
      header: "Status",
      cell: (info) => <StatusDot status={info.getValue<boolean>() ? "Active" : "Inactive"} />,
    }),
    column.accessor((product) => product.created_at ?? "", {
      id: "created",
      header: "Created",
      cell: (info) =>
        info.getValue<string>() ? (
          <span className="whitespace-nowrap">{formatDay(info.getValue<string>())}</span>
        ) : (
          <span className="text-t-muted">—</span>
        ),
    }),
    column.display({
      id: "actions",
      header: "",
      enableHiding: false,
      meta: { label: "Actions" },
      cell: ({ row: { original: product } }) => {
        const used = product.listing_count ?? 0;
        return (
          <RowActions>
            <EditButton label={`Edit ${product.name}`} onClick={() => startEdit(product)} />
            <RowMenu
              label={`More actions for ${product.name}`}
              items={[
                {
                  label: product.active ? "Mark inactive" : "Mark active",
                  icon: product.active ? Archive : ArchiveRestore,
                  disabled: update.isPending,
                  onSelect: () => void setActive([product], !product.active),
                },
                "separator",
                {
                  label: used > 0 ? "In use: can't delete" : "Delete",
                  icon: Trash2,
                  danger: true,
                  disabled: used > 0 || remove.isPending,
                  onSelect: () => deleteProduct(product),
                },
              ]}
            />
          </RowActions>
        );
      },
    }),
  ];

  return (
    <>
      <AdminPageHeader
        title="Products"
        count={catalog.data ? products.length : undefined}
        description="Manage the products traders can list on your marketplace."
        actions={<NewButton label="New product" onClick={startNew} />}
      />
      <Notice>{notice}</Notice>
      {(catalog.isError || actionError) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <FormAlert
            message={
              catalog.isError
                ? `Products could not be loaded: ${errorText(catalog.error)}`
                : actionError
            }
          />
          {catalog.isError && (
            <button
              type="button"
              onClick={() => void catalog.refetch()}
              className="h-9 rounded-lg border border-t-border px-3 text-sm font-medium hover:bg-t-bg"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => (open ? setFormOpen(true) : closeForm())}
        title={editing ? "Edit product" : "New product"}
        description="Traders pick from these products when they post under a commodity."
      >
        <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          {errors.form && (
            <div className="md:col-span-2">
              <FormAlert message={errors.form} />
            </div>
          )}
          <Field
            label="Commodity"
            error={errors.categoryId}
            hint={editing ? "A product stays in its commodity." : undefined}
          >
            {(id, hint) => (
              <select
                id={id}
                aria-describedby={hint}
                value={values.categoryId}
                disabled={Boolean(editing)}
                onChange={(e) => set("categoryId", e.target.value)}
                className={inputClass}
              >
                <option value="">Choose a commodity</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {category.name_am ? ` / ${category.name_am}` : ""}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Unit" hint="Prices and quantities are quoted per this unit.">
            {(id, hint) => (
              <select
                id={id}
                aria-describedby={hint}
                value={values.unit}
                onChange={(e) => set("unit", e.target.value as ProductUnit)}
                className={inputClass}
              >
                {PRODUCT_UNITS.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Name (English)" error={errors.name}>
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. White Sesame (Humera)"
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Name (Amharic)" hint="Optional">
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                lang="am"
                value={values.nameAm}
                onChange={(e) => set("nameAm", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field
            label="Description"
            hint="Optional: what traders should know about this product."
            className="md:col-span-2"
          >
            {(id, hint) => (
              <textarea
                id={id}
                aria-describedby={hint}
                rows={2}
                maxLength={1000}
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
                className={`${inputClass} h-auto py-2`}
              />
            )}
          </Field>
          <FormDialogActions
            className="md:col-span-2"
            submitLabel={saving ? "Saving…" : editing ? "Save changes" : "Add product"}
            onCancel={closeForm}
          />
        </form>
      </FormDialog>

      <AdminDataTable
        ariaLabel="Products"
        columns={columns}
        data={shown}
        loading={catalog.isPending}
        getRowId={(product) => product.id}
        initialSorting={[{ id: "name", desc: false }]}
        minWidth="900px"
        search={{
          placeholder: "Search products…",
          text: (product) => `${product.name} ${product.name_am ?? ""} ${product.category_name}`,
        }}
        filters={
          <>
            <select
              aria-label="Commodity"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={toolbarSelectClass}
            >
              <option value="all">All commodities</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Status"
              value={tab}
              onChange={(e) => setTab(e.target.value as ProductTab)}
              className={toolbarSelectClass}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </>
        }
        tabs={undefined}
        selectable
        bulkActions={(selected, clear) => (
          <>
            <button
              type="button"
              disabled={update.isPending}
              onClick={() => {
                void setActive(selected, true);
                clear();
              }}
              className={bulkButtonClass}
            >
              Mark active
            </button>
            <button
              type="button"
              disabled={update.isPending}
              onClick={() => {
                void setActive(selected, false);
                clear();
              }}
              className={bulkButtonClass}
            >
              Mark inactive
            </button>
          </>
        )}
        onRefresh={() => void catalog.refetch()}
        onExport={exportCsv}
        columnMenu
        itemNoun="products"
        pageSize={10}
        rowClassName={(product) => !product.active && "[&_td]:opacity-60"}
        emptyMessage="No products here yet."
      />
    </>
  );
}
