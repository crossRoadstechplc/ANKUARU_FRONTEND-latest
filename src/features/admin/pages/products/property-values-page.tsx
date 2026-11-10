import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import type { Attribute, AttributeValue } from "@/features/admin/api/catalog.api";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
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
  RowActions,
  RowMenu,
} from "@/features/admin/components/tables/table-cells";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import { useAttributes, useStaffCatalog } from "@/features/admin/hooks/use-catalog";
import { FormAlert } from "@/features/auth/components/form-alert";

type ValueRow = AttributeValue & { attribute: Attribute };
const column = createColumnHelper<ValueRow>();
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";

/** The choices a list attribute offers, with other spellings that mean the same. */
export function PropertyValuesPage() {
  const catalog = useStaffCatalog();
  const { attributes, addValue, removeValue, ...list } = useAttributes();
  const lists = attributes.filter((attribute) => attribute.input_type === "select");
  const [attributeId, setAttributeId] = useState("");
  const [value, setValue] = useState("");
  const [aliases, setAliases] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [filterId, setFilterId] = useState("all");
  const attribute = lists.find((item) => item.id === attributeId) ?? lists[0];

  const categoryName = (id: string) =>
    catalog.categories.find((category) => category.id === id)?.name ?? id;
  const scope = (item: Attribute) =>
    item.product_id
      ? (catalog.products.find((product) => product.id === item.product_id)?.name ??
        item.product_id)
      : "All products";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!attribute) return;
    const name = value.trim();
    if (!name) return setError("Enter a value.");
    if (attribute.values.some((item) => item.name.toLowerCase() === name.toLowerCase()))
      return setError(`${attribute.name} already has "${name}".`);
    addValue.mutate(
      {
        attributeId: attribute.id,
        name,
        aliases: aliases
          .split(",")
          .map((alias) => alias.trim())
          .filter(Boolean),
      },
      {
        onSuccess: (added) => {
          setValue("");
          setAliases("");
          setFormOpen(false);
          setNotice(`"${added.name}" added to ${attribute.name}.`);
        },
        onError: (failure) => setError(errorText(failure)),
      },
    );
  };

  const values: ValueRow[] = lists.flatMap((item) =>
    item.values.map((entry) => ({ ...entry, attribute: item })),
  );
  const rows = values.filter((item) => filterId === "all" || item.property_id === filterId);

  const columns = [
    column.accessor("name", {
      header: "Value",
      enableHiding: false,
      cell: ({ row: { original: item } }) => (
        <AvatarCell
          name={item.name}
          sub={item.aliases.length ? `Also: ${item.aliases.join(", ")}` : undefined}
        />
      ),
    }),
    column.accessor((item) => item.attribute.name, { id: "attribute", header: "Attribute" }),
    column.accessor((item) => categoryName(item.attribute.category_id), {
      id: "commodity",
      header: "Commodity",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    column.accessor((item) => scope(item.attribute), {
      id: "scope",
      header: "Applies to",
      cell: (info) => <span className="text-t-muted">{info.getValue<string>()}</span>,
    }),
    column.accessor((item) => item.aliases.length, {
      id: "spellings",
      header: "Other spellings",
      meta: { align: "right" },
    }),
    column.display({
      id: "actions",
      header: "",
      enableHiding: false,
      meta: { label: "Actions" },
      cell: ({ row: { original: item } }) => (
        <RowActions>
          <RowMenu
            label={`More actions for ${item.name}`}
            items={[
              {
                label: "Remove",
                icon: Trash2,
                danger: true,
                disabled: removeValue.isPending,
                onSelect: () => {
                  setActionError("");
                  removeValue.mutate(item.id, {
                    onSuccess: () =>
                      setNotice(`"${item.name}" removed from ${item.attribute.name}.`),
                    onError: (failure) => setActionError(errorText(failure)),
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
        title="Property values"
        count={list.data ? values.length : undefined}
        description="The choices traders pick from for list attributes, such as each grade or origin."
        actions={
          lists.length > 0 && (
            <NewButton
              label="New value"
              onClick={() => {
                setValue("");
                setAliases("");
                setError("");
                if (filterId !== "all") setAttributeId(filterId);
                setFormOpen(true);
              }}
            />
          )
        }
      />
      <Notice>{notice}</Notice>
      {(list.isError || actionError) && (
        <div className="mb-4">
          <FormAlert
            message={
              list.isError ? `Values could not be loaded: ${errorText(list.error)}` : actionError
            }
          />
        </div>
      )}
      {list.data && lists.length === 0 ? (
        <AdminCard title="No list attributes yet">
          <p className="text-sm text-t-muted">
            Values belong to attributes answered from a list.{" "}
            <Link
              to="/admin/products/properties"
              className="font-semibold text-t-primary underline"
            >
              Create an attribute
            </Link>{" "}
            with the answer type "Choice from a list" first.
          </p>
        </AdminCard>
      ) : (
        <>
          <FormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            title="New value"
            description="Add a choice to a list attribute. Other spellings help match imported listings."
          >
            <form noValidate onSubmit={submit} className="space-y-4">
              <Field label="Attribute">
                {(id) => (
                  <select
                    id={id}
                    value={attribute?.id}
                    onChange={(event) => {
                      setAttributeId(event.target.value);
                      setError("");
                    }}
                    className={inputClass}
                  >
                    {lists.map((item) => (
                      <option key={item.id} value={item.id}>
                        {categoryName(item.category_id)}: {item.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Value" error={error}>
                {(id, hint) => (
                  <input
                    id={id}
                    aria-describedby={hint}
                    value={value}
                    onChange={(event) => {
                      setValue(event.target.value);
                      setError("");
                    }}
                    placeholder="e.g. Grade 1, Yirgacheffe, Large"
                    className={inputClass}
                  />
                )}
              </Field>
              <Field
                label="Other spellings"
                hint="Optional, separated by commas, e.g. sidamo, sidamo region"
              >
                {(id, hint) => (
                  <input
                    id={id}
                    aria-describedby={hint}
                    value={aliases}
                    onChange={(e) => setAliases(e.target.value)}
                    className={inputClass}
                  />
                )}
              </Field>
              <FormDialogActions
                submitLabel={addValue.isPending ? "Adding…" : "Add value"}
                onCancel={() => setFormOpen(false)}
              />
            </form>
          </FormDialog>
          <AdminDataTable
            ariaLabel="Attribute values"
            columns={columns}
            data={rows}
            loading={list.isPending}
            getRowId={(item) => item.id}
            initialSorting={[{ id: "attribute", desc: false }]}
            minWidth="820px"
            search={{
              placeholder: "Search values…",
              text: (item) => `${item.name} ${item.aliases.join(" ")} ${item.attribute.name}`,
            }}
            filters={
              <select
                aria-label="Attribute"
                value={filterId}
                onChange={(event) => setFilterId(event.target.value)}
                className={toolbarSelectClass}
              >
                <option value="all">All attributes</option>
                {lists.map((item) => (
                  <option key={item.id} value={item.id}>
                    {categoryName(item.category_id)}: {item.name}
                  </option>
                ))}
              </select>
            }
            onRefresh={() => void list.refetch()}
            onExport={(items) =>
              downloadCsv(
                "attribute-values",
                ["Value", "Attribute", "Commodity", "Applies to", "Other spellings"],
                items.map((item) => [
                  item.name,
                  item.attribute.name,
                  categoryName(item.attribute.category_id),
                  scope(item.attribute),
                  item.aliases.join("; "),
                ]),
              )
            }
            columnMenu
            itemNoun="values"
            pageSize={10}
            emptyMessage="No values yet. Use New value to add one."
          />
        </>
      )}
    </>
  );
}
