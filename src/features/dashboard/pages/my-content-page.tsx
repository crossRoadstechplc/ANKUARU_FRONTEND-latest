import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ExternalLink, FileText, MapPin, Plus } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import {
  fetchMyContentSubmissions,
  submitContent,
  type ContentSubmission,
  type ContentSubmissionInput,
} from "@/features/dashboard/api/content-submissions.api";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PageHeader, StatusTag, Tag } from "@/features/dashboard/components/ui/workspace";
import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { useSession } from "@/features/auth/hooks/use-session";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import type { NewsCategory } from "@/features/marketplace/data/news";
import { queryKeys } from "@/shared/api/query-keys";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

type Kind = ContentSubmission["kind"];

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const formatDate = (iso: string | null, withTime = true) =>
  iso ? (withTime ? dateTime : dateOnly).format(new Date(iso)) : "—";

/** Page wording per kind, so tenders and events each read as their own page. */
const PAGE = {
  Tender: {
    title: "My tenders",
    button: "New tender",
    empty: "No tenders yet",
    emptyAction: "Submit a tender",
    icon: FileText,
  },
  Event: {
    title: "My events",
    button: "New event",
    empty: "No events yet",
    emptyAction: "Submit an event",
    icon: CalendarDays,
  },
} as const;

/** The trader's own tenders. */
export function MyTendersPage() {
  return <MyContentPage kind="Tender" />;
}

/** The trader's own events. */
export function MyEventsPage() {
  return <MyContentPage kind="Event" />;
}

/**
 * One kind of the trader's own content (tenders or events): everything they submitted,
 * with its review status, and a form to submit a new one for the team to review.
 */
function MyContentPage({ kind }: { kind: Kind }) {
  const page = PAGE[kind];
  const [creating, setCreating] = useState(false);
  // One request feeds both pages; each shows only its own kind.
  const submissions = useQuery({
    queryKey: queryKeys.me.contentSubmissions,
    queryFn: fetchMyContentSubmissions,
  });
  const items = useMemo(
    () => (submissions.data ?? []).filter((item) => item.kind === kind),
    [submissions.data, kind],
  );

  return (
    <>
      <PageHeader
        title={page.title}
        extra={
          <button type="button" className={wsButton.primary} onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            {page.button}
          </button>
        }
      />

      <DashPanel title={`Submitted (${items.length})`}>
        {submissions.isPending ? (
          <div role="status" aria-label="Loading your submissions" className="space-y-3">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-16 animate-pulse rounded-md bg-t-bg" />
            ))}
          </div>
        ) : submissions.isError ? (
          <p role="alert" className="text-sm text-t-muted">
            Your submissions could not be loaded.{" "}
            <button
              type="button"
              onClick={() => void submissions.refetch()}
              className={wsButton.link}
            >
              Try again
            </button>
          </p>
        ) : items.length === 0 ? (
          <EmptyHint
            icon={page.icon}
            title={page.empty}
            action={
              <button
                type="button"
                className={emptyHintActionClass}
                onClick={() => setCreating(true)}
              >
                {page.emptyAction}
              </button>
            }
          />
        ) : (
          <ul className="divide-y divide-t-border">
            {items.map((item) => (
              <SubmissionRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </DashPanel>

      <SubmitDialog kind={creating ? kind : null} onClose={() => setCreating(false)} />
    </>
  );
}

function SubmissionRow({ item }: { item: ContentSubmission }) {
  const isTender = item.kind === "Tender";
  return (
    <li className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={isTender ? "gold" : "purple"}>{item.kind}</Tag>
          <StatusTag status={item.status} />
        </div>
        <p className="mt-1.5 truncate text-sm font-semibold text-t-ink">{item.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-t-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            {isTender
              ? `Deadline ${formatDate(item.deadline_at)}`
              : `Starts ${formatDate(item.starts_at)}`}
          </span>
          {item.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              {item.location}
            </span>
          )}
          <span>Submitted {formatDate(item.created_at, false)}</span>
        </p>
      </div>
      {item.status === "Published" &&
        (isTender ? (
          <Link
            to="/tenders/$tenderId"
            params={{ tenderId: item.id }}
            className={cn(wsButton.default, "shrink-0 self-start sm:self-center")}
          >
            View live
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>
        ) : (
          <Link
            to="/events/$eventId"
            params={{ eventId: item.id }}
            className={cn(wsButton.default, "shrink-0 self-start sm:self-center")}
          >
            View live
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>
        ))}
    </li>
  );
}

const CATEGORIES: NewsCategory[] = ["Market", "Export", "Origins", "Policy", "Platform"];

type Values = {
  title: string;
  summary: string;
  body: string;
  category: NewsCategory;
  source: string;
  location: string;
  quantity: string;
  deadline: string;
  starts: string;
  ends: string;
  contact: string;
  link: string;
  image: string;
};

const blank = (source: string): Values => ({
  title: "",
  summary: "",
  body: "",
  category: "Market",
  source,
  location: "",
  quantity: "",
  deadline: "",
  starts: "",
  ends: "",
  contact: "",
  link: "",
  image: "",
});

/** A `datetime-local` value ("2026-12-01T10:00") as an ISO timestamp, or null. */
const toIso = (value: string) => (value ? new Date(value).toISOString() : null);
const orNull = (value: string) => value.trim() || null;

/** The form a trader fills to submit a tender or an event for review. */
function SubmitDialog({ kind, onClose }: { kind: Kind | null; onClose: () => void }) {
  return (
    <Dialog open={kind !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="theme-digital trader-console flex max-h-[90dvh] max-w-xl flex-col gap-0 border-t-border bg-t-surface p-0 text-t-ink"
      >
        {kind && <SubmitForm key={kind} kind={kind} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function SubmitForm({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Values>(() => blank(user?.display_name ?? ""));
  const [problem, setProblem] = useState<string | null>(null);
  const isTender = kind === "Tender";
  const set = (field: keyof Values) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const save = useMutation({
    mutationFn: () => {
      const input: ContentSubmissionInput = {
        kind,
        title: values.title.trim(),
        summary: values.summary.trim(),
        body: (values.body.trim() || values.summary).trim(),
        category: values.category,
        source: values.source.trim(),
        image_url: orNull(values.image),
        location: orNull(values.location),
        quantity: isTender ? orNull(values.quantity) : null,
        deadline_at: isTender ? toIso(values.deadline) : null,
        starts_at: isTender ? null : toIso(values.starts),
        ends_at: isTender ? null : toIso(values.ends),
        contact: orNull(values.contact),
        link_url: orNull(values.link),
      };
      return submitContent(input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.contentSubmissions });
      onClose();
    },
    onError: (error) => setProblem(error instanceof Error ? error.message : "Could not submit."),
  });

  /** The checks the server makes, caught here first so the message is immediate. */
  const validate = () => {
    if (values.title.trim().length < 3) return "Enter a title (at least 3 characters).";
    if (values.summary.trim().length < 10) return "Write a short summary (at least 10 characters).";
    if (values.source.trim().length < 2) return "Enter your organisation's name.";
    if (isTender) {
      if (!values.location.trim()) return "Enter the tender region or delivery location.";
      if (!values.deadline) return "Enter the submission deadline.";
      if (new Date(values.deadline).getTime() <= Date.now())
        return "The deadline must be in the future.";
    } else {
      if (!values.starts) return "Enter when the event starts.";
      if (new Date(values.starts).getTime() <= Date.now())
        return "The start must be in the future.";
      if (values.ends && new Date(values.ends) < new Date(values.starts))
        return "The event must end after it starts.";
    }
    for (const url of [values.link, values.image]) {
      if (url.trim() && !/^https?:\/\//i.test(url.trim()))
        return "Links must start with http:// or https://.";
    }
    return null;
  };

  return (
    <>
      <DialogHeader className="shrink-0 border-b border-t-border p-5 pr-12 text-left">
        <DialogTitle>{isTender ? "Submit a tender" : "Submit an event"}</DialogTitle>
      </DialogHeader>
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          const issue = validate();
          setProblem(issue);
          if (!issue) save.mutate();
        }}
      >
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <Field label="Title" required>
            <input
              value={values.title}
              onChange={(e) => set("title")(e.target.value)}
              maxLength={200}
              placeholder={
                isTender ? "Supply of 500 t washed coffee" : "Coffee buyers' meetup, Addis"
              }
              className={cn(wsInput, "h-9 w-full")}
            />
          </Field>
          <Field label="Summary" required>
            <textarea
              value={values.summary}
              onChange={(e) => set("summary")(e.target.value)}
              maxLength={800}
              rows={2}
              className={cn(wsInput, "h-auto w-full py-2")}
            />
          </Field>
          <Field label="Details">
            <textarea
              value={values.body}
              onChange={(e) => set("body")(e.target.value)}
              rows={4}
              className={cn(wsInput, "h-auto w-full py-2")}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Organisation" required>
              <input
                value={values.source}
                onChange={(e) => set("source")(e.target.value)}
                maxLength={120}
                className={cn(wsInput, "h-9 w-full")}
              />
            </Field>
            <Field label="Category">
              <select
                value={values.category}
                onChange={(e) => set("category")(e.target.value)}
                className={cn(wsInput, "h-9 w-full")}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={isTender ? "Region or delivery location" : "Venue"} required={isTender}>
              <input
                value={values.location}
                onChange={(e) => set("location")(e.target.value)}
                maxLength={200}
                className={cn(wsInput, "h-9 w-full")}
              />
            </Field>
            {isTender ? (
              <>
                <Field label="Quantity">
                  <input
                    value={values.quantity}
                    onChange={(e) => set("quantity")(e.target.value)}
                    maxLength={120}
                    placeholder="500 tonnes"
                    className={cn(wsInput, "h-9 w-full")}
                  />
                </Field>
                <Field label="Submission deadline" required>
                  <input
                    type="datetime-local"
                    value={values.deadline}
                    onChange={(e) => set("deadline")(e.target.value)}
                    className={cn(wsInput, "h-9 w-full")}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Starts" required>
                  <input
                    type="datetime-local"
                    value={values.starts}
                    onChange={(e) => set("starts")(e.target.value)}
                    className={cn(wsInput, "h-9 w-full")}
                  />
                </Field>
                <Field label="Ends">
                  <input
                    type="datetime-local"
                    value={values.ends}
                    onChange={(e) => set("ends")(e.target.value)}
                    className={cn(wsInput, "h-9 w-full")}
                  />
                </Field>
              </>
            )}
            <Field label="Contact">
              <input
                value={values.contact}
                onChange={(e) => set("contact")(e.target.value)}
                maxLength={500}
                className={cn(wsInput, "h-9 w-full")}
              />
            </Field>
            <Field label="Link">
              <input
                type="url"
                value={values.link}
                onChange={(e) => set("link")(e.target.value)}
                placeholder="https://"
                className={cn(wsInput, "h-9 w-full")}
              />
            </Field>
          </div>
          <Field label="Photo link">
            <input
              type="url"
              value={values.image}
              onChange={(e) => set("image")(e.target.value)}
              placeholder="https://"
              className={cn(wsInput, "h-9 w-full")}
            />
          </Field>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-t-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p role={problem ? "alert" : undefined} className="text-sm text-red-700">
            {problem}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={wsButton.default} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={wsButton.primary} disabled={save.isPending}>
              {save.isPending ? "Submitting…" : "Submit for review"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-t-ink">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden>
            {" "}
            *
          </span>
        )}
      </span>
      {children}
    </label>
  );
}
