import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { Eye, EyeOff, LoaderCircle, Pencil, Send, Star, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  createAdminExchangeRate,
  createAdminPost,
  fetchAdminExchangeRates,
  fetchAdminPosts,
  updateAdminPost,
  updateAdminPostStatus,
  type AdminNewsPost,
  type CreateNewsPostInput,
  type ExchangeRate,
} from "@/features/admin/api/content.api";
import { Field, inputClass, Notice } from "@/features/admin/components/demo-ui";
import { AdminPageHeader, StatusBadge } from "@/features/admin/components/page/admin-page";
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
import { contentDetailRows, localInputToIso } from "@/features/marketplace/lib/content-details";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

export type ContentTab = "posts" | "rates";
export type PostKind = "News" | "Tender" | "Event";

const KIND_COPY: Record<
  PostKind,
  { title: string; description: string; newLabel: string; aria: string; publicPage: string }
> = {
  News: {
    title: "News posts",
    description: "Marketplace news. Published posts appear on the public news page.",
    newLabel: "New post",
    aria: "News posts",
    publicPage: "news page",
  },
  Tender: {
    title: "Tenders",
    description: "Procurement notices. Published tenders appear on the public tenders page.",
    newLabel: "New tender",
    aria: "Tenders",
    publicPage: "tenders page",
  },
  Event: {
    title: "Events",
    description:
      "Trade forums, expos and industry events. Published events appear on the public events page.",
    newLabel: "New event",
    aria: "Events",
    publicPage: "events page",
  },
};

const postColumn = createColumnHelper<AdminNewsPost>();
const rateColumn = createColumnHelper<ExchangeRate>();
const rateColumns = [
  rateColumn.accessor((rate) => `${rate.base_currency}/${rate.quote_currency}`, {
    id: "pair",
    header: "Currency pair",
    cell: ({ row: { original: rate } }) => (
      <AvatarCell
        name={`${rate.base_currency}/${rate.quote_currency}`}
        sub={`1 ${rate.base_currency} in ${rate.quote_currency}`}
      />
    ),
  }),
  rateColumn.accessor((rate) => Number(rate.rate), {
    id: "rate",
    header: "Rate",
    meta: { align: "right" },
    cell: ({ row: { original: rate } }) => rate.rate,
  }),
  rateColumn.accessor("effective_at", {
    header: "Effective from",
    meta: { align: "right" },
    cell: (info) => (
      <span className="text-xs text-t-muted">{displayDate(info.getValue<string>())}</span>
    ),
  }),
];

const CATEGORIES = ["Market", "Origins", "Platform", "Export", "Policy"] as const;

type PostValues = {
  title: string;
  title_am: string;
  summary: string;
  body: string;
  category: CreateNewsPostInput["category"];
  source: string;
  image_url: string;
  featured: boolean;
  location: string;
  quantity: string;
  deadline_at: string;
  starts_at: string;
  ends_at: string;
  contact: string;
  link_url: string;
};
type PostErrors = Partial<
  Record<"title" | "summary" | "body" | "source" | "image_url" | "ends_at" | "link_url", string>
>;

const EMPTY_POST: PostValues = {
  title: "",
  title_am: "",
  summary: "",
  body: "",
  category: "Market",
  source: "ANKUARU",
  image_url: "",
  featured: false,
  location: "",
  quantity: "",
  deadline_at: "",
  starts_at: "",
  ends_at: "",
  contact: "",
  link_url: "",
};

const nowLocal = () => new Date().toISOString().slice(0, 16);

/** ISO string → local `datetime-local` value ("" when empty), for editing. */
function isoToLocalInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** A saved post as form values, so it can be edited. */
function postToValues(post: AdminNewsPost): PostValues {
  return {
    title: post.title,
    title_am: post.title_am ?? "",
    summary: post.summary,
    body: post.body,
    category: post.category,
    source: post.source,
    image_url: post.image_url ?? "",
    featured: post.featured,
    location: post.location ?? "",
    quantity: post.quantity ?? "",
    deadline_at: isoToLocalInput(post.deadline_at),
    starts_at: isoToLocalInput(post.starts_at),
    ends_at: isoToLocalInput(post.ends_at),
    contact: post.contact ?? "",
    link_url: post.link_url ?? "",
  };
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

function displayDate(value: string | null) {
  if (!value) return "Not published";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
}

/** Live news posts or exchange rates in a table; adding opens a dialog on the page. */
export function AdminContentPage({
  tab = "posts",
  kind = "News",
}: {
  tab?: ContentTab;
  kind?: PostKind;
}) {
  return tab === "rates" ? <RatesPage /> : <PostsPage kind={kind} />;
}

/* ------------------------------------------------------------------ */
/* News posts                                                          */
/* ------------------------------------------------------------------ */

function PostsPage({ kind }: { kind: PostKind }) {
  const copy = KIND_COPY[kind];
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<PostValues>(EMPTY_POST);
  /** The post being edited; null while writing a new one. */
  const [editing, setEditing] = useState<AdminNewsPost | null>(null);
  const [errors, setErrors] = useState<PostErrors>({});
  const [previewing, setPreviewing] = useState<AdminNewsPost | null>(null);
  const [status, setStatus] = useState<"all" | AdminNewsPost["status"]>("all");
  const [category, setCategory] = useState("all");
  const [notice, setNotice] = useState("");

  const postsQuery = useQuery({
    queryKey: queryKeys.content.posts(kind),
    queryFn: () => fetchAdminPosts(kind),
  });
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.content.posts(kind) });
    await queryClient.invalidateQueries({
      queryKey:
        kind === "Tender"
          ? queryKeys.content.tenders
          : kind === "Event"
            ? queryKeys.content.events
            : queryKeys.content.news,
    });
    await queryClient.invalidateQueries({ queryKey: queryKeys.me.contentSubmissions });
  };
  const createPost = useMutation({
    mutationFn: createAdminPost,
    onSuccess: async (created) => {
      await refresh();
      setFormOpen(false);
      setNotice(
        created.status === "Published"
          ? `"${created.title}" published.`
          : `"${created.title}" saved as a draft.`,
      );
    },
  });
  const updatePost = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Omit<CreateNewsPostInput, "status"> }) =>
      updateAdminPost(id, input),
    onSuccess: async (saved) => {
      await refresh();
      setFormOpen(false);
      setEditing(null);
      setNotice(`Changes to "${saved.title}" saved.`);
    },
  });
  const setPostStatus = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Exclude<AdminNewsPost["status"], "Pending Review">;
    }) => updateAdminPostStatus(id, status),
    onSuccess: async (_, { status: next }) => {
      await refresh();
      setNotice(
        next === "Published"
          ? "Post published."
          : next === "Rejected"
            ? "Submission rejected."
            : "Post moved to drafts.",
      );
    },
  });

  const posts = postsQuery.data ?? [];
  const inCategory = posts.filter((post) => category === "all" || post.category === category);
  const shown = inCategory.filter((post) => status === "all" || post.status === status);

  const set = <K extends keyof PostValues>(key: K, value: PostValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const startNew = () => {
    setEditing(null);
    setValues(EMPTY_POST);
    setErrors({});
    setNotice("");
    createPost.reset();
    updatePost.reset();
    setFormOpen(true);
  };

  const startEdit = (post: AdminNewsPost) => {
    setEditing(post);
    setValues(postToValues(post));
    setErrors({});
    setNotice("");
    createPost.reset();
    updatePost.reset();
    setFormOpen(true);
  };

  const saving = createPost.isPending || updatePost.isPending;
  const saveError = createPost.error ?? updatePost.error;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const publish = Boolean(
      (event.nativeEvent as SubmitEvent).submitter?.hasAttribute("data-publish"),
    );
    const problems: PostErrors = {};
    if (values.title.trim().length < 3)
      problems.title = "Enter a headline of at least 3 characters.";
    if (values.summary.trim().length < 10)
      problems.summary = "Write a summary of at least 10 characters.";
    if (values.body.trim().length < 10)
      problems.body = "Write the article (10 characters or more).";
    if (values.source.trim().length < 2) problems.source = "Enter the source.";
    if (values.image_url.trim() && !/^https?:\/\//i.test(values.image_url.trim()))
      problems.image_url = "The image URL must start with http:// or https://.";
    if (values.link_url.trim() && !/^https?:\/\//i.test(values.link_url.trim()))
      problems.link_url = "The link must start with http:// or https://.";
    if (values.starts_at && values.ends_at && values.ends_at < values.starts_at)
      problems.ends_at = "The event must end after it starts.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const isTender = kind === "Tender";
    const isEvent = kind === "Event";
    const input: Omit<CreateNewsPostInput, "status"> = {
      location: kind === "News" ? null : values.location.trim() || null,
      quantity: isTender ? values.quantity.trim() || null : null,
      deadline_at: isTender ? localInputToIso(values.deadline_at) : null,
      starts_at: isEvent ? localInputToIso(values.starts_at) : null,
      ends_at: isEvent ? localInputToIso(values.ends_at) : null,
      contact: kind === "News" ? null : values.contact.trim() || null,
      link_url: kind === "News" ? null : values.link_url.trim() || null,
      title: values.title.trim(),
      title_am: values.title_am.trim() || null,
      summary: values.summary.trim(),
      body: values.body.trim(),
      category: values.category,
      kind,
      source: values.source.trim(),
      image_url: values.image_url.trim() || null,
      featured: values.featured,
    };
    // Editing keeps the post's status; a new post is saved as a draft or published.
    if (editing) updatePost.mutate({ id: editing.id, input });
    else createPost.mutate({ ...input, status: publish ? "Published" : "Draft" });
  };

  const toggle = (post: AdminNewsPost) =>
    setPostStatus.mutate({
      id: post.id,
      status: post.status === "Published" ? "Draft" : "Published",
    });

  const postColumns = [
    postColumn.accessor("title", {
      header: "Headline",
      enableHiding: false,
      cell: ({ row: { original: post } }) => (
        <div className="max-w-md">
          <AvatarCell
            name={post.title}
            letter={post.category}
            sub={post.title_am ?? post.source}
            {...(post.title_am ? { subLang: "am" } : {})}
          />
        </div>
      ),
    }),
    postColumn.accessor("category", {
      header: "Category",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    ...(kind !== "News"
      ? [
          postColumn.accessor("submitter_name", {
            header: "Submitted by",
            cell: ({ row: { original: post } }) =>
              post.submitter_name ?? (post.submitted_by ? "Client" : "Staff"),
          }),
        ]
      : []),
    postColumn.accessor("featured", {
      header: "Featured",
      cell: (info) =>
        info.getValue<boolean>() ? (
          <span className="inline-flex items-center gap-1 text-t-primary">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden /> Featured
          </span>
        ) : (
          <span className="text-t-muted">—</span>
        ),
    }),
    postColumn.accessor("status", {
      header: "Status",
      cell: (info) => <StatusDot status={info.getValue<string>()} />,
    }),
    postColumn.accessor((post) => post.published_at ?? post.created_at, {
      id: "date",
      header: "Date",
      cell: (info) => (
        <span className="text-xs text-t-muted">{displayDate(info.getValue<string>())}</span>
      ),
    }),
    postColumn.display({
      id: "actions",
      header: "Actions",
      enableHiding: false,
      cell: ({ row: { original: post } }) => (
        <RowActions>
          <IconAction
            label={`Preview ${post.title}`}
            title="Preview"
            icon={Eye}
            onClick={() => setPreviewing(post)}
          />
          <EditButton label={`Edit ${post.title}`} onClick={() => startEdit(post)} />
          <IconAction
            label={`${post.status === "Published" ? "Unpublish" : "Publish"} ${post.title}`}
            title={
              post.status === "Published"
                ? "Unpublish"
                : post.submitted_by
                  ? "Approve and publish"
                  : "Publish"
            }
            icon={post.status === "Published" ? EyeOff : Send}
            tone={post.status === "Published" ? "neutral" : "success"}
            disabled={setPostStatus.isPending}
            onClick={() => toggle(post)}
          />
          <RowMenu
            label={`More actions for ${post.title}`}
            items={[
              { label: "Preview", icon: Eye, onSelect: () => setPreviewing(post) },
              { label: "Edit", icon: Pencil, onSelect: () => startEdit(post) },
              {
                label:
                  post.status === "Published"
                    ? "Unpublish"
                    : post.submitted_by
                      ? "Approve and publish"
                      : "Publish",
                icon: post.status === "Published" ? EyeOff : Send,
                disabled: setPostStatus.isPending,
                onSelect: () => toggle(post),
              },
              ...(post.submitted_by && post.status !== "Rejected" && post.status !== "Published"
                ? [
                    {
                      label: "Reject submission",
                      icon: X,
                      disabled: setPostStatus.isPending,
                      onSelect: () => setPostStatus.mutate({ id: post.id, status: "Rejected" }),
                    },
                  ]
                : []),
            ]}
          />
        </RowActions>
      ),
    }),
  ];

  return (
    <>
      <AdminPageHeader
        title={copy.title}
        count={postsQuery.data?.length}
        description={copy.description}
        actions={<NewButton label={copy.newLabel} onClick={startNew} />}
      />
      <Notice>{notice}</Notice>
      {setPostStatus.error && <RequestError error={setPostStatus.error} />}

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        title={editing ? `Edit “${editing.title}”` : copy.newLabel}
        description={
          editing
            ? `Changes appear on the ${copy.publicPage} as soon as you save. Its status (${editing.status}) stays the same.`
            : `Save a draft to finish later, or publish it to the ${copy.publicPage}.`
        }
      >
        <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          {saveError && (
            <div className="md:col-span-2">
              <RequestError error={saveError} />
            </div>
          )}
          <Field label="Headline" error={errors.title} className="md:col-span-2">
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                maxLength={200}
                value={values.title}
                onChange={(e) => set("title", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Amharic headline" hint="Optional" className="md:col-span-2">
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                lang="am"
                maxLength={200}
                value={values.title_am}
                onChange={(e) => set("title_am", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Category">
            {(id) => (
              <select
                id={id}
                value={values.category}
                onChange={(e) => set("category", e.target.value as PostValues["category"])}
                className={inputClass}
              >
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            )}
          </Field>
          <Field
            label={
              kind === "Tender" ? "Issuing organization" : kind === "Event" ? "Organizer" : "Source"
            }
            error={errors.source}
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                maxLength={120}
                value={values.source}
                onChange={(e) => set("source", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field
            label="Summary"
            error={errors.summary}
            hint="One or two sentences shown on the news card."
            className="md:col-span-2"
          >
            {(id, hint) => (
              <textarea
                id={id}
                aria-describedby={hint}
                rows={2}
                maxLength={800}
                value={values.summary}
                onChange={(e) => set("summary", e.target.value)}
                className={`${inputClass} h-auto py-2`}
              />
            )}
          </Field>
          <Field
            label={
              kind === "Tender"
                ? "Requirements and scope"
                : kind === "Event"
                  ? "About the event"
                  : "Article"
            }
            error={errors.body}
            className="md:col-span-2"
          >
            {(id, hint) => (
              <textarea
                id={id}
                aria-describedby={hint}
                rows={8}
                maxLength={50000}
                value={values.body}
                onChange={(e) => set("body", e.target.value)}
                className={`${inputClass} h-auto py-2`}
              />
            )}
          </Field>
          {kind !== "News" && (
            <>
              {kind === "Tender" ? (
                <>
                  <Field label="Submission deadline" hint="Optional">
                    {(id, hint) => (
                      <input
                        id={id}
                        aria-describedby={hint}
                        type="datetime-local"
                        value={values.deadline_at}
                        onChange={(e) => set("deadline_at", e.target.value)}
                        className={inputClass}
                      />
                    )}
                  </Field>
                  <Field label="Quantity" hint="Optional, e.g. 500 MT">
                    {(id, hint) => (
                      <input
                        id={id}
                        aria-describedby={hint}
                        maxLength={120}
                        value={values.quantity}
                        onChange={(e) => set("quantity", e.target.value)}
                        className={inputClass}
                      />
                    )}
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Starts" hint="Optional">
                    {(id, hint) => (
                      <input
                        id={id}
                        aria-describedby={hint}
                        type="datetime-local"
                        value={values.starts_at}
                        onChange={(e) => set("starts_at", e.target.value)}
                        className={inputClass}
                      />
                    )}
                  </Field>
                  <Field label="Ends" hint="Optional" error={errors.ends_at}>
                    {(id, hint) => (
                      <input
                        id={id}
                        aria-describedby={hint}
                        type="datetime-local"
                        min={values.starts_at || undefined}
                        value={values.ends_at}
                        onChange={(e) => set("ends_at", e.target.value)}
                        className={inputClass}
                      />
                    )}
                  </Field>
                </>
              )}
              <Field
                label={kind === "Tender" ? "Region / delivery location" : "Venue / location"}
                hint="Optional"
                className="md:col-span-2"
              >
                {(id, hint) => (
                  <input
                    id={id}
                    aria-describedby={hint}
                    maxLength={200}
                    value={values.location}
                    onChange={(e) => set("location", e.target.value)}
                    className={inputClass}
                  />
                )}
              </Field>
              <Field
                label={kind === "Tender" ? "How to apply" : "Registration details"}
                hint="Optional"
                className="md:col-span-2"
              >
                {(id, hint) => (
                  <textarea
                    id={id}
                    aria-describedby={hint}
                    rows={2}
                    maxLength={500}
                    value={values.contact}
                    onChange={(e) => set("contact", e.target.value)}
                    className={`${inputClass} h-auto py-2`}
                  />
                )}
              </Field>
              <Field
                label={kind === "Tender" ? "Application link" : "Registration link"}
                hint="Optional"
                error={errors.link_url}
                className="md:col-span-2"
              >
                {(id, hint) => (
                  <input
                    id={id}
                    aria-describedby={hint}
                    type="url"
                    placeholder="https://"
                    value={values.link_url}
                    onChange={(e) => set("link_url", e.target.value)}
                    className={inputClass}
                  />
                )}
              </Field>
            </>
          )}
          <Field
            label="Image URL"
            error={errors.image_url}
            hint="Optional"
            className="md:col-span-2"
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                type="url"
                placeholder="https://"
                value={values.image_url}
                onChange={(e) => set("image_url", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <label className="flex items-center gap-2 text-sm text-t-ink md:col-span-2">
            <input
              type="checkbox"
              checked={values.featured}
              onChange={(e) => set("featured", e.target.checked)}
              className="h-4 w-4 accent-[var(--t-primary)]"
            />
            Feature this story
          </label>
          {/* Publish (or Save changes) comes first in the DOM so Enter submits it; order- keeps it on the right. */}
          <div className="flex flex-wrap justify-end gap-2 pt-1 md:col-span-2">
            <button
              type="submit"
              data-publish={editing ? undefined : true}
              disabled={saving}
              className={cn(btnPrimary, "order-3 h-10 px-5 text-sm")}
            >
              {saving && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />}
              {editing ? "Save changes" : "Publish"}
            </button>
            {!editing && (
              <button
                type="submit"
                disabled={saving}
                className={cn(
                  btnGhost,
                  "order-2 h-10 border border-t-border px-4 text-sm text-t-ink",
                )}
              >
                Save draft
              </button>
            )}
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

      {postsQuery.error && <RequestError error={postsQuery.error} />}
      <AdminDataTable
        ariaLabel={copy.aria}
        columns={postColumns}
        data={shown}
        loading={postsQuery.isPending}
        getRowId={(post) => post.id}
        initialSorting={[{ id: "date", desc: true }]}
        minWidth="900px"
        search={{
          placeholder: "Search posts…",
          text: (post) => `${post.title} ${post.title_am ?? ""} ${post.category} ${post.source}`,
        }}
        filters={
          <>
            <select
              aria-label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
              className={toolbarSelectClass}
            >
              <option value="all">All statuses</option>
              {kind !== "News" && <option value="Pending Review">Pending Review</option>}
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              {kind !== "News" && <option value="Rejected">Rejected</option>}
            </select>
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={toolbarSelectClass}
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </>
        }
        tabs={undefined}
        selectable
        bulkActions={(selected, clear) => (
          <>
            <button
              type="button"
              disabled={setPostStatus.isPending}
              onClick={() => {
                for (const post of selected.filter((item) => item.status !== "Published"))
                  setPostStatus.mutate({ id: post.id, status: "Published" });
                clear();
              }}
              className={bulkButtonClass}
            >
              Publish
            </button>
            <button
              type="button"
              disabled={setPostStatus.isPending}
              onClick={() => {
                for (const post of selected.filter((item) => item.status !== "Draft"))
                  setPostStatus.mutate({ id: post.id, status: "Draft" });
                clear();
              }}
              className={bulkButtonClass}
            >
              Move to drafts
            </button>
          </>
        )}
        columnMenu
        itemNoun="posts"
        pageSize={10}
        emptyMessage={posts.length ? "No posts here." : "No posts yet. Add your first story."}
      />

      <Dialog open={previewing !== null} onOpenChange={(open) => !open && setPreviewing(null)}>
        <DialogContent className="theme-digital admin-console max-h-[90dvh] max-w-2xl overflow-y-auto rounded-2xl border-t-border bg-t-surface text-t-ink">
          {previewing && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={previewing.status} />
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-t-primary">
                    {previewing.category}
                  </span>
                </div>
                <DialogTitle className="font-display text-xl">{previewing.title}</DialogTitle>
                {previewing.title_am && (
                  <p lang="am" className="text-sm text-t-muted">
                    {previewing.title_am}
                  </p>
                )}
                <DialogDescription className="text-t-muted">{previewing.summary}</DialogDescription>
              </DialogHeader>
              {previewing.image_url && (
                <img
                  src={previewing.image_url}
                  alt=""
                  className="max-h-64 w-full rounded-xl object-cover"
                />
              )}
              {kind !== "News" && <PreviewDetails post={previewing} kind={kind} />}
              <p className="whitespace-pre-wrap text-sm leading-7 text-t-ink">{previewing.body}</p>
              <p className="text-xs text-t-muted">
                {previewing.source} ·{" "}
                {displayDate(previewing.published_at ?? previewing.created_at)}
              </p>
              {previewing.submitted_by && previewing.status !== "Published" && (
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={setPostStatus.isPending || previewing.status === "Rejected"}
                    className={btnGhost}
                    onClick={() =>
                      setPostStatus.mutate(
                        { id: previewing.id, status: "Rejected" },
                        { onSuccess: () => setPreviewing(null) },
                      )
                    }
                  >
                    Reject submission
                  </button>
                  <button
                    type="button"
                    disabled={setPostStatus.isPending}
                    className={btnPrimary}
                    onClick={() =>
                      setPostStatus.mutate(
                        { id: previewing.id, status: "Published" },
                        { onSuccess: () => setPreviewing(null) },
                      )
                    }
                  >
                    Approve and publish
                  </button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function PreviewDetails({ post, kind }: { post: AdminNewsPost; kind: "Tender" | "Event" }) {
  const rows = contentDetailRows(
    {
      location: post.location,
      quantity: post.quantity,
      deadlineAt: post.deadline_at,
      startsAt: post.starts_at,
      endsAt: post.ends_at,
      contact: post.contact,
      linkUrl: post.link_url,
    },
    kind === "Tender" ? "tender" : "event",
  );
  if (!rows.length && !post.link_url) return null;
  return (
    <dl className="grid gap-3 rounded-xl border border-t-border bg-t-bg p-4 text-sm sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="text-xs text-t-muted">{row.label}</dt>
          <dd className="mt-0.5 whitespace-pre-wrap break-words text-t-ink">{row.value}</dd>
        </div>
      ))}
      {post.link_url && (
        <div className="sm:col-span-2">
          <dt className="text-xs text-t-muted">
            {kind === "Tender" ? "Application link" : "Registration link"}
          </dt>
          <dd className="mt-0.5 break-all">
            <a
              href={post.link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-t-primary hover:underline"
            >
              {post.link_url}
            </a>
          </dd>
        </div>
      )}
    </dl>
  );
}

/* ------------------------------------------------------------------ */
/* Exchange rates                                                      */
/* ------------------------------------------------------------------ */

function RatesPage() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    base_currency: "USD",
    quote_currency: "ETB",
    rate: "",
    effective_at: nowLocal(),
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [notice, setNotice] = useState("");

  const ratesQuery = useQuery({
    queryKey: queryKeys.content.exchangeRates,
    queryFn: fetchAdminExchangeRates,
  });
  const createRate = useMutation({
    mutationFn: createAdminExchangeRate,
    onSuccess: async (_, input) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.content.exchangeRates });
      setFormOpen(false);
      setNotice(`${input.base_currency}/${input.quote_currency} rate of ${input.rate} saved.`);
    },
  });
  const rates = ratesQuery.data ?? [];
  const pairs = [...new Set(rates.map((rate) => `${rate.base_currency}/${rate.quote_currency}`))];
  const [pair, setPair] = useState("all");

  const set = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const startNew = () => {
    setForm((current) => ({ ...current, rate: "", effective_at: nowLocal() }));
    setErrors({});
    setNotice("");
    createRate.reset();
    setFormOpen(true);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problems: typeof errors = {};
    const code = /^[A-Za-z]{3}$/;
    if (!code.test(form.base_currency.trim())) problems.base_currency = "Use a 3-letter code.";
    if (!code.test(form.quote_currency.trim())) problems.quote_currency = "Use a 3-letter code.";
    if (!(Number(form.rate) > 0)) problems.rate = "Enter a rate above 0.";
    if (!form.effective_at) problems.effective_at = "Choose when the rate applies from.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    createRate.mutate({
      base_currency: form.base_currency.trim().toUpperCase(),
      quote_currency: form.quote_currency.trim().toUpperCase(),
      rate: form.rate,
      effective_at: new Date(form.effective_at).toISOString(),
    });
  };

  return (
    <>
      <AdminPageHeader
        title="Exchange rates"
        count={ratesQuery.data?.length}
        description="Currency rates by effective time. Earlier rates stay in the history."
        actions={<NewButton label="New rate" onClick={startNew} />}
      />
      <Notice>{notice}</Notice>

      <FormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="New exchange rate"
        description="Rates are stored with an effective time so earlier entries stay available."
      >
        <form noValidate onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          {createRate.error && (
            <div className="md:col-span-2">
              <RequestError error={createRate.error} />
            </div>
          )}
          <Field label="Base currency" error={errors.base_currency}>
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                maxLength={3}
                value={form.base_currency}
                onChange={(e) => set("base_currency", e.target.value)}
                className={`${inputClass} uppercase`}
              />
            )}
          </Field>
          <Field label="Quote currency" error={errors.quote_currency}>
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                maxLength={3}
                value={form.quote_currency}
                onChange={(e) => set("quote_currency", e.target.value)}
                className={`${inputClass} uppercase`}
              />
            )}
          </Field>
          <Field
            label="Rate"
            error={errors.rate}
            hint={`${form.quote_currency.toUpperCase() || "Quote"} per 1 ${form.base_currency.toUpperCase() || "base"}`}
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                inputMode="decimal"
                value={form.rate}
                onChange={(e) => set("rate", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Effective from" error={errors.effective_at}>
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                type="datetime-local"
                value={form.effective_at}
                onChange={(e) => set("effective_at", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <div className="flex justify-end gap-2 pt-1 md:col-span-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-10 rounded-lg px-4 text-sm font-medium text-t-muted hover:bg-t-bg hover:text-t-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createRate.isPending}
              className={cn(btnPrimary, "h-10 px-5 text-sm")}
            >
              {createRate.isPending && (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
              )}
              Save rate
            </button>
          </div>
        </form>
      </FormDialog>

      {ratesQuery.error && <RequestError error={ratesQuery.error} />}
      <AdminDataTable
        ariaLabel="Exchange rate history"
        columns={rateColumns}
        data={rates.filter(
          (rate) => pair === "all" || `${rate.base_currency}/${rate.quote_currency}` === pair,
        )}
        loading={ratesQuery.isPending}
        getRowId={(rate) => rate.id}
        initialSorting={[{ id: "effective_at", desc: true }]}
        minWidth="560px"
        search={{
          placeholder: "Search currency…",
          text: (rate) => `${rate.base_currency}/${rate.quote_currency}`,
        }}
        filters={
          <select
            aria-label="Currency pair"
            value={pair}
            onChange={(e) => setPair(e.target.value)}
            className={toolbarSelectClass}
          >
            <option value="all">All pairs</option>
            {pairs.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        }
        itemNoun="rates"
        pageSize={10}
        emptyMessage="No exchange rates recorded yet."
      />
    </>
  );
}

function LoadingMessage() {
  return (
    <p className="flex items-center justify-center gap-2 py-10 text-sm text-t-muted">
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> Loading…
    </p>
  );
}

function RequestError({ error }: { error: unknown }) {
  return (
    <p
      role="alert"
      className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      {errorText(error)}
    </p>
  );
}
