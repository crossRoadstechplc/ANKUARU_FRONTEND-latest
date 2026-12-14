import { createColumnHelper } from "@tanstack/react-table";
import { ExternalLink, Eye, EyeOff, Pencil, Send, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import {
  createResource,
  deleteResource,
  fetchAdminResources,
  updateResource,
  type Resource,
  type ResourceInput,
} from "@/features/admin/api/content.api";

import { formatDay } from "@/features/admin/components/charts/charts";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost, btnPrimary } from "@/features/admin/components/page/buttons";
import { FormDialog, NewButton } from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import {
  AvatarCell,
  Chip,
  EditButton,
  IconAction,
  RowActions,
  RowMenu,
  StatusDot,
} from "@/features/admin/components/tables/table-cells";
import { bulkButtonClass } from "@/features/admin/components/tables/table-utils";
import { usePublicCatalog } from "@/features/admin/hooks/use-catalog";
import { FormAlert } from "@/features/auth/components/form-alert";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

const column = createColumnHelper<Resource>();

const TYPES: Resource["type"][] = ["Guide", "Report", "Regulation", "Video"];

type Values = {
  title: string;
  type: Resource["type"];
  categoryId: string;
  summary: string;
  body: string;
  link: string;
  provider: string;
  access: Resource["access"];
};
const EMPTY: Values = {
  title: "",
  type: "Guide",
  categoryId: "all",
  summary: "",
  body: "",
  link: "",
  provider: "",
  access: "open",
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";

/** Guides, reports, regulations and videos for traders, in a table; adding and editing open a dialog. */
export function ResourcesPage() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: queryKeys.content.resources, queryFn: fetchAdminResources });
  const resources = list.data ?? [];
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.content.resources });
  const save = useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: ResourceInput }) =>
      id ? updateResource(id, input) : createResource(input),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteResource(id),
    onSuccess: refresh,
  });
  const { categories } = usePublicCatalog();
  const commodityLabel = (id: string) =>
    id === "all" ? "All commodities" : (categories.find((item) => item.id === id)?.name ?? id);
  const [actionError, setActionError] = useState("");
  const [formError, setFormError] = useState("");
  const [editing, setEditing] = useState<Resource | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string | undefined>>>({});
  const [previewing, setPreviewing] = useState<Resource | null>(null);
  const [status] = useState<"all" | Resource["status"]>("all");
  const [notice, setNotice] = useState("");
  const [type, setType] = useState<"all" | Resource["type"]>("all");
  const ofType = resources.filter((resource) => type === "all" || resource.type === type);
  const shown = ofType.filter((resource) => status === "all" || resource.status === status);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const openForm = (resource: Resource | null) => {
    setEditing(resource);
    setValues(
      resource
        ? {
            title: resource.title,
            type: resource.type,
            categoryId: resource.category_id,
            summary: resource.summary,
            body: resource.body,
            link: resource.link,
            provider: resource.provider ?? "",
            access: resource.access,
          }
        : EMPTY,
    );
    setErrors({});
    setFormError("");
    setNotice("");
    setFormOpen(true);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const publish = Boolean(
      (event.nativeEvent as SubmitEvent).submitter?.hasAttribute("data-publish"),
    );
    const problems: typeof errors = {};
    if (values.title.trim().length < 4) problems.title = "Enter a title of at least 4 characters.";
    if (values.summary.trim().length < 10)
      problems.summary = "Write a short summary (10 characters or more).";
    if (values.link.trim() && !/^https?:\/\//i.test(values.link.trim()))
      problems.link = "The link must start with http:// or https://.";
    if (values.type === "Video" && !values.link.trim()) problems.link = "Videos need a link.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const title = values.title.trim();
    setFormError("");
    save.mutate(
      {
        id: editing?.id ?? null,
        input: {
          title,
          type: values.type,
          category_id: values.categoryId,
          summary: values.summary.trim(),
          body: values.body.trim(),
          link: values.link.trim(),
          provider: values.provider.trim() || null,
          access: values.access,
          status: publish ? "Published" : "Draft",
        },
      },
      {
        onSuccess: () => {
          setFormOpen(false);
          setNotice(`${title} ${publish ? "published" : "saved as a draft"}.`);
        },
        onError: (error) => setFormError(errorText(error)),
      },
    );
  };

  const togglePublished = async (items: Resource[], publish: boolean) => {
    setActionError("");
    const changing = items.filter((resource) => (resource.status === "Published") !== publish);
    const results = await Promise.allSettled(
      changing.map(({ id, created_at: _c, updated_at: _u, ...input }) =>
        save.mutateAsync({ id, input: { ...input, status: publish ? "Published" : "Draft" } }),
      ),
    );
    const failed = results.filter((result) => result.status === "rejected");
    const done = changing.length - failed.length;
    if (failed.length)
      setActionError(
        `${failed.length} could not be changed: ${errorText((failed[0] as PromiseRejectedResult).reason)}`,
      );
    setNotice(
      !done
        ? ""
        : done === 1
          ? `${changing[0]!.title} ${publish ? "published" : "moved to drafts"}.`
          : `${done} resources ${publish ? "published" : "moved to drafts"}.`,
    );
  };

  const columns = [
    column.accessor("title", {
      header: "Title",
      enableHiding: false,
      cell: ({ row: { original: resource } }) => (
        <div className="max-w-sm">
          <AvatarCell
            name={resource.title}
            letter={resource.type}
            sub={[
              resource.access === "restricted" ? "Restricted" : "",
              resource.provider ?? "",
              resource.summary,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        </div>
      ),
    }),
    column.accessor("type", {
      header: "Type",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    column.accessor((resource) => commodityLabel(resource.category_id), {
      id: "commodity",
      header: "Commodity",
    }),
    column.accessor("status", {
      header: "Status",
      cell: (info) => <StatusDot status={info.getValue<string>()} />,
    }),
    column.accessor("created_at", {
      header: "Created",
      cell: (info) => (
        <span className="text-xs text-t-muted">{formatDay(info.getValue<string>())}</span>
      ),
    }),
    column.display({
      id: "actions",
      header: "Actions",
      enableHiding: false,
      cell: ({ row: { original: resource } }) => (
        <RowActions>
          <IconAction
            label={`Preview ${resource.title}`}
            title="Preview"
            icon={Eye}
            onClick={() => setPreviewing(resource)}
          />
          <EditButton label={`Edit ${resource.title}`} onClick={() => openForm(resource)} />
          <IconAction
            label={`${resource.status === "Published" ? "Unpublish" : "Publish"} ${resource.title}`}
            title={resource.status === "Published" ? "Unpublish" : "Publish"}
            icon={resource.status === "Published" ? EyeOff : Send}
            tone={resource.status === "Published" ? "neutral" : "success"}
            onClick={() => void togglePublished([resource], resource.status !== "Published")}
          />
          <RowMenu
            label={`More actions for ${resource.title}`}
            items={[
              { label: "Preview", icon: Eye, onSelect: () => setPreviewing(resource) },
              { label: "Edit", icon: Pencil, onSelect: () => openForm(resource) },
              {
                label: resource.status === "Published" ? "Unpublish" : "Publish",
                icon: resource.status === "Published" ? EyeOff : Send,
                onSelect: () => void togglePublished([resource], resource.status !== "Published"),
              },
              "separator",
              {
                label: "Delete",
                icon: Trash2,
                danger: true,
                onSelect: () => {
                  setActionError("");
                  remove.mutate(resource.id, {
                    onSuccess: () => setNotice(`${resource.title} deleted.`),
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
        title="Resources"
        count={list.data ? resources.length : undefined}
        actions={<NewButton label="New resource" onClick={() => openForm(null)} />}
      />
      <Notice>{notice}</Notice>
      {(list.isError || actionError) && (
        <div className="mb-4">
          <FormAlert
            message={
              list.isError ? `Resources could not be loaded: ${errorText(list.error)}` : actionError
            }
          />
        </div>
      )}

      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Edit resource" : "New resource"}
      >
        <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          {formError && (
            <div className="md:col-span-2">
              <FormAlert message={formError} />
            </div>
          )}
          <Field label="Title" error={errors.title} className="md:col-span-2">
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                value={values.title}
                onChange={(e) => set("title", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Type">
            {(id) => (
              <select
                id={id}
                value={values.type}
                onChange={(e) => set("type", e.target.value as Resource["type"])}
                className={inputClass}
              >
                {TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Commodity">
            {(id) => (
              <select
                id={id}
                value={values.categoryId}
                onChange={(e) => set("categoryId", e.target.value)}
                className={inputClass}
              >
                <option value="all">All commodities</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            label="Summary"
            error={errors.summary}
            hint="One or two sentences shown on the resource card."
            className="md:col-span-2"
          >
            {(id, hint) => (
              <textarea
                id={id}
                aria-describedby={hint}
                rows={2}
                maxLength={300}
                value={values.summary}
                onChange={(e) => set("summary", e.target.value)}
                className={`${inputClass} h-auto py-2`}
              />
            )}
          </Field>
          <Field label="Content" hint="Optional for links and videos." className="md:col-span-2">
            {(id, hint) => (
              <textarea
                id={id}
                aria-describedby={hint}
                rows={5}
                value={values.body}
                onChange={(e) => set("body", e.target.value)}
                className={`${inputClass} h-auto py-2`}
              />
            )}
          </Field>
          <Field
            label="Link"
            error={errors.link}
            hint="A document, video or external page."
            className="md:col-span-2"
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                type="url"
                value={values.link}
                onChange={(e) => set("link", e.target.value)}
                placeholder="https://"
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Provider" hint="The organisation that supplied the document, if any.">
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                maxLength={120}
                value={values.provider}
                onChange={(e) => set("provider", e.target.value)}
                placeholder="e.g. Ethiopian Coffee and Tea Authority"
                className={inputClass}
              />
            )}
          </Field>
          <Field
            label="Access"
            hint="Every file needs an approved request. Restricted also hides the description until then."
          >
            {(id, hint) => (
              <select
                id={id}
                aria-describedby={hint}
                value={values.access}
                onChange={(e) => set("access", e.target.value as Resource["access"])}
                className={inputClass}
              >
                <option value="open">Description public, file on request</option>
                <option value="restricted">Restricted: description and file on request</option>
              </select>
            )}
          </Field>
          {/* Publish comes first in the DOM so Enter publishes; order- keeps it on the right. */}
          <div className="flex flex-wrap justify-end gap-2 pt-1 md:col-span-2">
            <button
              type="submit"
              data-publish
              className={cn(btnPrimary, "order-3 h-10 px-5 text-sm")}
            >
              Publish
            </button>
            <button
              type="submit"
              className={cn(
                btnGhost,
                "order-2 h-10 border border-t-border px-4 text-sm text-t-ink",
              )}
            >
              Save draft
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="order-1 h-10 rounded-lg px-4 text-sm font-medium text-t-muted hover:bg-t-bg hover:text-t-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      </FormDialog>

      <AdminDataTable
        ariaLabel="Resources"
        columns={columns}
        data={shown}
        getRowId={(resource) => resource.id}
        initialSorting={[{ id: "created_at", desc: true }]}
        loading={list.isPending}
        onRefresh={() => void list.refetch()}
        minWidth="900px"
        search={{
          placeholder: "Search resources…",
          text: (resource) =>
            `${resource.title} ${resource.summary} ${resource.type} ${commodityLabel(resource.category_id)}`,
        }}
        filters={
          <select
            aria-label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            className={toolbarSelectClass}
          >
            <option value="all">All types</option>
            {TYPES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        }
        tabs={undefined}
        selectable
        bulkActions={(selected, clear) => (
          <>
            <button
              type="button"
              onClick={() => {
                void togglePublished(selected, true);
                clear();
              }}
              className={bulkButtonClass}
            >
              Publish
            </button>
            <button
              type="button"
              onClick={() => {
                void togglePublished(selected, false);
                clear();
              }}
              className={bulkButtonClass}
            >
              Move to drafts
            </button>
          </>
        )}
        columnMenu
        itemNoun="resources"
        pageSize={10}
        emptyMessage={resources.length ? "No resources here." : "No resources yet."}
      />

      <Dialog open={previewing !== null} onOpenChange={(open) => !open && setPreviewing(null)}>
        <DialogContent className="theme-digital admin-console max-h-[90dvh] max-w-2xl overflow-y-auto rounded-2xl border-t-border bg-t-surface text-t-ink">
          {previewing && (
            <>
              <DialogHeader>
                <p className="text-xs font-semibold uppercase tracking-wide text-t-primary">
                  {previewing.type} · {commodityLabel(previewing.category_id)}
                </p>
                <DialogTitle className="font-display text-xl">{previewing.title}</DialogTitle>
                <DialogDescription className="text-t-muted">{previewing.summary}</DialogDescription>
              </DialogHeader>
              {previewing.body && (
                <p className="whitespace-pre-line text-sm leading-6 text-t-ink/90">
                  {previewing.body}
                </p>
              )}
              {previewing.link && (
                <a
                  href={previewing.link}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary hover:underline"
                >
                  Open {previewing.type === "Video" ? "video" : "link"}{" "}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
