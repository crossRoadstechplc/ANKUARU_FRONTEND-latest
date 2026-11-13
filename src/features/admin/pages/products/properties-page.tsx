import { createColumnHelper } from "@tanstack/react-table";
import { Link, useNavigate } from "@tanstack/react-router";
import { ListChecks, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import type { Attribute, AttributeInputType } from "@/features/admin/api/catalog.api";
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
  IconAction,
  RowActions,
  RowMenu,
  StatusDot,
} from "@/features/admin/components/tables/table-cells";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import { useAttributes, useStaffCatalog } from "@/features/admin/hooks/use-catalog";
import { FormAlert } from "@/features/auth/components/form-alert";

const column = createColumnHelper<Attribute>();

const INPUT_TYPES: { value: AttributeInputType; label: string }[] = [
  { value: "select", label: "Choice from a list" },
  { value: "number", label: "Number" },
  { value: "text", label: "Free text" },
];
const typeLabel = (type: AttributeInputType) =>
  INPUT_TYPES.find((item) => item.value === type)?.label ?? type;
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";

/** Attributes listings describe, e.g. grade or origin, for a commodity or one product. */
export function PropertiesPage() {
  const catalog = useStaffCatalog();
  const { attributes, create, remove, ...list } = useAttributes();
  const [categoryId, setCategoryId] = useState("");
  const [productId, setProductId] = useState("");
  const [name, setName] = useState("");
  const [inputType, setInputType] = useState<AttributeInputType>("select");
  const [required, setRequired] = useState(false);
  const [errors, setErrors] = useState<{
    category?: string | undefined;
    name?: string | undefined;
    form?: string | undefined;
  }>({});
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [commodity, setCommodity] = useState("all");
  const [tab, setTab] = useState<"all" | AttributeInputType>("all");
  const navigate = useNavigate();

  const categoryName = (id: string) =>
    catalog.categories.find((category) => category.id === id)?.name ?? id;
  const appliesTo = (attribute: Attribute) =>
    attribute.product_id
      ? (catalog.products.find((product) => product.id === attribute.product_id)?.name ??
        attribute.product_id)
      : "All products";

  const openForm = () => {
    setName("");
    setErrors({});
    setCategoryId(commodity === "all" ? "" : commodity);
    setProductId("");
    setFormOpen(true);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems: typeof errors = {};
    if (!categoryId) problems.category = "Choose a commodity.";
    const trimmed = name.trim();
    if (trimmed.length < 2) problems.name = "Enter a name of at least 2 characters.";
    else if (
      attributes.some(
        (attribute) =>
          attribute.category_id === categoryId &&
          attribute.name.toLowerCase() === trimmed.toLowerCase(),
      )
    )
      problems.name = "This commodity already has an attribute with that name.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    create.mutate(
      {
        category_id: categoryId,
        product_id: productId || null,
        name: trimmed,
        input_type: inputType,
        required,
      },
      {
        onSuccess: () => {
          setFormOpen(false);
          setNotice(
            inputType === "select"
              ? `${trimmed} added. Add the choices traders pick from under Attribute values.`
              : `${trimmed} added.`,
          );
        },
        onError: (error) => setErrors({ form: errorText(error) }),
      },
    );
  };

  const inCategory = attributes.filter(
    (attribute) => commodity === "all" || attribute.category_id === commodity,
  );
  const rows = inCategory.filter((attribute) => tab === "all" || attribute.input_type === tab);

  const columns = [
    column.accessor("name", {
      header: "Attribute",
      enableHiding: false,
      cell: ({ row: { original: attribute } }) => (
        <AvatarCell name={attribute.name} sub={appliesTo(attribute)} />
      ),
    }),
    column.accessor((attribute) => categoryName(attribute.category_id), {
      id: "commodity",
      header: "Commodity",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    column.accessor((attribute) => typeLabel(attribute.input_type), {
      id: "type",
      header: "Answer type",
    }),
    column.accessor(
      (attribute) => (attribute.input_type === "select" ? attribute.values.length : -1),
      {
        id: "values",
        header: "Values",
        meta: { align: "right" },
        cell: ({ row: { original: attribute } }) =>
          attribute.input_type !== "select" ? (
            <span className="text-t-muted">—</span>
          ) : (
            <Link
              to="/admin/products/values"
              className="text-t-primary hover:underline"
              title="Manage values"
            >
              {attribute.values.length}
            </Link>
          ),
      },
    ),
    column.accessor("required", {
      header: "Required",
      cell: (info) =>
        info.getValue<boolean>() ? (
          <StatusDot status="Required" tone="info" />
        ) : (
          <StatusDot status="Optional" tone="neutral" />
        ),
    }),
    column.display({
      id: "actions",
      header: "",
      enableHiding: false,
      meta: { label: "Actions" },
      cell: ({ row: { original: attribute } }) => (
        <RowActions>
          {attribute.input_type === "select" && (
            <IconAction
              label={`Manage values of ${attribute.name}`}
              title="Manage values"
              icon={ListChecks}
              onClick={() => void navigate({ to: "/admin/products/values" })}
            />
          )}
          <RowMenu
            label={`More actions for ${attribute.name}`}
            items={[
              attribute.input_type === "select" && {
                label: "Manage values",
                icon: ListChecks,
                onSelect: () => void navigate({ to: "/admin/products/values" }),
              },
              attribute.input_type === "select" && "separator",
              {
                label: "Delete",
                icon: Trash2,
                danger: true,
                disabled: remove.isPending,
                onSelect: () => {
                  setActionError("");
                  remove.mutate(attribute.id, {
                    onSuccess: () => setNotice(`${attribute.name} and its values deleted.`),
                    onError: (error) => setActionError(errorText(error)),
                  });
                },
              },
            ]}
          />
        </RowActions>
      ),
    }),
  ];

  return (
    <>
      <AdminPageHeader
        count={list.data ? attributes.length : undefined}
        title="Properties"
        description="Attributes describe a listing, such as grade, origin or size. Traders answer them when they post."
        actions={<NewButton label="New attribute" onClick={openForm} />}
      />
      <Notice>
        {notice}
        {notice.includes("Attribute values") && (
          <>
            {" "}
            <Link to="/admin/products/values" className="underline">
              Add values
            </Link>
          </>
        )}
      </Notice>
      {(list.isError || actionError) && (
        <div className="mb-4">
          <FormAlert
            message={
              list.isError
                ? `Attributes could not be loaded: ${errorText(list.error)}`
                : actionError
            }
          />
        </div>
      )}
      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="New attribute"
        description="Choose the commodity it belongs to and how traders answer it."
      >
        <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          {errors.form && (
            <div className="md:col-span-2">
              <FormAlert message={errors.form} />
            </div>
          )}
          <Field label="Commodity" error={errors.category}>
            {(id, hint) => (
              <select
                id={id}
                aria-describedby={hint}
                value={categoryId}
                onChange={(event) => {
                  setCategoryId(event.target.value);
                  setProductId("");
                  setErrors((current) => ({ ...current, category: undefined }));
                }}
                className={inputClass}
              >
                <option value="">Choose a commodity</option>
                {catalog.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Applies to" hint="Every product in the commodity, or just one.">
            {(id, hint) => (
              <select
                id={id}
                aria-describedby={hint}
                value={productId}
                disabled={!categoryId}
                onChange={(e) => setProductId(e.target.value)}
                className={inputClass}
              >
                <option value="">All products</option>
                {catalog.products
                  .filter((product) => product.category_id === categoryId)
                  .map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
              </select>
            )}
          </Field>
          <Field label="Attribute name" error={errors.name}>
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
                placeholder="e.g. Moisture, Variety, Size"
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Answer type">
            {(id) => (
              <select
                id={id}
                value={inputType}
                onChange={(e) => setInputType(e.target.value as AttributeInputType)}
                className={inputClass}
              >
                {INPUT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="h-4 w-4 accent-[var(--t-primary)]"
            />
            Traders must fill this in
          </label>
          <FormDialogActions
            className="md:col-span-2"
            submitLabel={create.isPending ? "Adding…" : "Add attribute"}
            onCancel={() => setFormOpen(false)}
          />
        </form>
      </FormDialog>

      <AdminDataTable
        ariaLabel="Product attributes"
        columns={columns}
        data={rows}
        loading={list.isPending}
        getRowId={(attribute) => attribute.id}
        initialSorting={[{ id: "commodity", desc: false }]}
        minWidth="860px"
        search={{
          placeholder: "Search attributes…",
          text: (attribute) =>
            `${attribute.name} ${categoryName(attribute.category_id)} ${appliesTo(attribute)}`,
        }}
        filters={
          <select
            aria-label="Commodity"
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className={toolbarSelectClass}
          >
            <option value="all">All commodities</option>
            {catalog.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        }
        tabs={undefined}
        onRefresh={() => void list.refetch()}
        onExport={(items) =>
          downloadCsv(
            "attributes",
            ["Attribute", "Commodity", "Applies to", "Answer type", "Values", "Required"],
            items.map((attribute) => [
              attribute.name,
              categoryName(attribute.category_id),
              appliesTo(attribute),
              typeLabel(attribute.input_type),
              attribute.values.map((value) => value.name).join("; "),
              attribute.required ? "Yes" : "No",
            ]),
          )
        }
        columnMenu
        itemNoun="attributes"
        pageSize={10}
        emptyMessage={attributes.length ? "No attributes here." : "No attributes yet."}
      />
    </>
  );
}
