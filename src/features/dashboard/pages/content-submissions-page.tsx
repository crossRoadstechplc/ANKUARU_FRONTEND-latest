import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";

import {
  fetchMyContentSubmissions,
  submitContent,
  type ContentSubmission,
  type ContentSubmissionInput,
} from "@/features/dashboard/api/content-submissions.api";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { formatNewsDate, newsCategories } from "@/features/marketplace/data/news";
import {
  formatContentDate,
  formatEventWhen,
  localInputToIso,
  nowLocalInput,
} from "@/features/marketplace/lib/content-details";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";

export function ContentSubmissionsPage({ kind }: { kind: ContentSubmissionInput["kind"] }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const label = kind.toLowerCase();
  const submissions = useQuery({
    queryKey: queryKeys.me.contentSubmissions,
    queryFn: fetchMyContentSubmissions,
  });
  const create = useMutation({
    mutationFn: submitContent,
    onSuccess: (created) => {
      setOpen(false);
      setNotice(
        `“${created.title}” was submitted for admin review. It will appear publicly only after approval.`,
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.contentSubmissions });
      void queryClient.invalidateQueries({ queryKey: queryKeys.content.posts(kind) });
    },
  });
  const items = (submissions.data ?? []).filter((item) => item.kind === kind);

  return (
    <>
      <PageHeader
        title={`My ${label}s`}
        subtitle={`Submit a ${label} for admin review and track its publication status.`}
        extra={
          <>
            <button
              type="button"
              className={wsButton.default}
              disabled={submissions.isFetching}
              onClick={() => void submissions.refetch()}
            >
              Refresh
            </button>
            <button
              type="button"
              className={wsButton.primary}
              onClick={() => {
                create.reset();
                setOpen(true);
              }}
            >
              Submit {label}
            </button>
          </>
        }
      />
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-t-border bg-t-soft p-4 text-sm text-t-ink"
        >
          {notice}
        </p>
      )}
      {submissions.error ? (
        <p role="alert" className="text-sm text-red-600">
          {submissions.error.message}
        </p>
      ) : submissions.isPending ? (
        <LoadingRegion label={`Loading your ${label}s`} className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </LoadingRegion>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-t-border p-8 text-center text-t-muted">
          No {label}s submitted yet.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-lg border border-t-border bg-t-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-t-ink">{item.title}</h2>
                <span className="rounded-md border border-t-border bg-t-bg px-2 py-1 text-xs font-semibold text-t-ink">
                  {item.status}
                </span>
              </div>
              <p className="mt-2 text-sm text-t-muted">{item.summary}</p>
              <SubmissionDetails item={item} />
              <p className="mt-3 text-xs text-t-muted">
                Submitted {formatNewsDate(item.created_at)} · {item.source}
              </p>
              {item.status === "Pending Review" && (
                <p className="mt-3 text-sm text-t-muted">
                  Awaiting admin review. This {label} is not public yet.
                </p>
              )}
              {item.status === "Rejected" && (
                <p className="mt-3 text-sm text-t-muted">
                  This submission was not approved. You can submit a revised {label} for review.
                </p>
              )}
              {item.status === "Draft" && (
                <p className="mt-3 text-sm text-t-muted">
                  Held as a draft by an admin. This {label} is not public.
                </p>
              )}
              {item.status === "Published" &&
                (kind === "Tender" ? (
                  <Link
                    to="/tenders/$tenderId"
                    params={{ tenderId: item.id }}
                    className={`${wsButton.link} mt-3`}
                  >
                    View published tender
                  </Link>
                ) : (
                  <Link
                    to="/events/$eventId"
                    params={{ eventId: item.id }}
                    className={`${wsButton.link} mt-3`}
                  >
                    View published event
                  </Link>
                ))}
            </article>
          ))}
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!create.isPending) setOpen(next);
        }}
      >
        <DialogContent className="theme-digital max-h-[90dvh] max-w-2xl overflow-y-auto border-t-border bg-t-surface text-t-ink">
          <DialogHeader>
            <DialogTitle>Submit {label}</DialogTitle>
            <DialogDescription>
              An admin will check your submission before publishing it.
            </DialogDescription>
          </DialogHeader>
          <SubmissionForm
            kind={kind}
            pending={create.isPending}
            error={create.error}
            onSubmit={(input) => create.mutate(input)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function SubmissionDetails({ item }: { item: ContentSubmission }) {
  const rows =
    item.kind === "Tender"
      ? [
          ["Deadline", formatContentDate(item.deadline_at)],
          ["Location", item.location],
          ["Quantity", item.quantity],
        ]
      : [
          ["When", formatEventWhen(item.starts_at, item.ends_at)],
          ["Where", item.location],
        ];
  const shown = rows.filter((row): row is [string, string] => Boolean(row[1]));
  if (!shown.length) return null;
  return (
    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {shown.map(([label, value]) => (
        <div key={label} className="flex gap-1.5">
          <dt className="text-t-muted">{label}:</dt>
          <dd className="text-t-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type FieldName =
  | "title"
  | "source"
  | "summary"
  | "body"
  | "location"
  | "quantity"
  | "deadline_at"
  | "starts_at"
  | "ends_at"
  | "contact"
  | "link_url"
  | "image_url";
type FieldErrors = Partial<Record<FieldName, string>>;

const FORM_COPY = {
  Tender: {
    title: "Tender title",
    titlePlaceholder: "e.g. Washed Sidama coffee supply — 500 MT",
    source: "Issuing organization",
    summary: "Short summary",
    summaryHint: "One or two sentences shown on the tender card.",
    body: "Requirements and scope",
    bodyHint: "Product specification, grade, packaging, delivery terms and eligibility.",
    location: "Region / delivery location",
    locationPlaceholder: "e.g. Sidama, delivered to Addis Ababa",
    contact: "How to apply",
    contactHint: "Documents to submit, where to send bids, and a contact person.",
    link: "Application link",
  },
  Event: {
    title: "Event name",
    titlePlaceholder: "e.g. Ethiopian Coffee Export Forum 2027",
    source: "Organizer",
    summary: "Short summary",
    summaryHint: "One or two sentences shown on the event card.",
    body: "About the event",
    bodyHint: "Agenda, speakers, who should attend and any fees.",
    location: "Venue / location",
    locationPlaceholder: "e.g. Skylight Hotel, Addis Ababa",
    contact: "Registration details",
    contactHint: "How to register, deadlines, and a contact person.",
    link: "Registration link",
  },
} as const;

function SubmissionForm({
  kind,
  pending,
  error,
  onSubmit,
}: {
  kind: ContentSubmissionInput["kind"];
  pending: boolean;
  error: Error | null;
  onSubmit: (input: ContentSubmissionInput) => void;
}) {
  const copy = FORM_COPY[kind];
  const isTender = kind === "Tender";
  const [errors, setErrors] = useState<FieldErrors>({});
  const [startsAt, setStartsAt] = useState("");
  const minDate = nowLocalInput();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: FieldName | "category") => String(data.get(name) ?? "").trim();
    const now = Date.now();
    const problems: FieldErrors = {};
    if (text("title").length < 3) problems.title = "Enter a title of at least 3 characters.";
    if (text("source").length < 2) problems.source = `Enter the ${copy.source.toLowerCase()}.`;
    if (text("summary").length < 10)
      problems.summary = "Write a summary of at least 10 characters.";
    if (text("body").length < 10) problems.body = "Add at least 10 characters of detail.";
    if (!text("location")) problems.location = `Enter the ${copy.location.toLowerCase()}.`;
    const deadline = localInputToIso(text("deadline_at"));
    const starts = localInputToIso(text("starts_at"));
    const ends = localInputToIso(text("ends_at"));
    if (isTender) {
      if (!deadline) problems.deadline_at = "Enter the submission deadline.";
      else if (Date.parse(deadline) <= now)
        problems.deadline_at = "The deadline must be in the future.";
    } else {
      if (!starts) problems.starts_at = "Enter when the event starts.";
      else if (Date.parse(starts) <= now) problems.starts_at = "The start must be in the future.";
      if (starts && ends && Date.parse(ends) < Date.parse(starts))
        problems.ends_at = "The event must end after it starts.";
    }
    const link = text("link_url");
    if (link && !/^https?:\/\//i.test(link))
      problems.link_url = "The link must start with http:// or https://.";
    if (!text("contact") && !link)
      problems.contact = isTender
        ? "Explain how suppliers can apply, or add an application link."
        : "Add registration details or a registration link.";
    const image = text("image_url");
    if (image && !/^https?:\/\//i.test(image))
      problems.image_url = "The image URL must start with http:// or https://.";
    setErrors(problems);
    if (Object.keys(problems).length) {
      const first = Object.keys(problems)[0];
      event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    onSubmit({
      kind,
      title: text("title"),
      summary: text("summary"),
      body: text("body"),
      source: text("source"),
      category: text("category") as ContentSubmissionInput["category"],
      image_url: image || null,
      location: text("location") || null,
      quantity: isTender ? text("quantity") || null : null,
      deadline_at: isTender ? deadline : null,
      starts_at: isTender ? null : starts,
      ends_at: isTender ? null : ends,
      contact: text("contact") || null,
      link_url: link || null,
    });
  };

  const control = (name: FieldName) => ({
    name,
    id: `submission-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": `submission-${name}-hint`,
    onInput: () => errors[name] && setErrors((current) => ({ ...current, [name]: undefined })),
    className: `${wsInput} w-full`,
  });
  const area = `${wsInput} w-full h-auto py-2`;

  return (
    <form noValidate onSubmit={submit} className="space-y-6">
      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error.message}
        </p>
      )}
      <fieldset disabled={pending} className="space-y-6 disabled:opacity-60">
        <Section title="Basics">
          <FormField name="title" label={copy.title} error={errors.title} className="sm:col-span-2">
            <input {...control("title")} maxLength={200} placeholder={copy.titlePlaceholder} />
          </FormField>
          <FormField name="source" label={copy.source} error={errors.source}>
            <input {...control("source")} maxLength={120} autoComplete="organization" />
          </FormField>
          <FormField name="category" label="Sector">
            <select
              name="category"
              id="submission-category"
              className={`${wsInput} w-full`}
              defaultValue={isTender ? "Market" : "Export"}
            >
              {newsCategories
                .filter((category) => category !== "All")
                .map((category) => (
                  <option key={category}>{category}</option>
                ))}
            </select>
          </FormField>
        </Section>

        <Section title={isTender ? "Tender terms" : "Date and place"}>
          {isTender ? (
            <>
              <FormField name="deadline_at" label="Submission deadline" error={errors.deadline_at}>
                <input {...control("deadline_at")} type="datetime-local" min={minDate} />
              </FormField>
              <FormField
                name="quantity"
                label="Quantity"
                hint="Optional, e.g. 500 MT"
                error={errors.quantity}
              >
                <input {...control("quantity")} maxLength={120} />
              </FormField>
            </>
          ) : (
            <>
              <FormField name="starts_at" label="Starts" error={errors.starts_at}>
                <input
                  {...control("starts_at")}
                  type="datetime-local"
                  min={minDate}
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                />
              </FormField>
              <FormField name="ends_at" label="Ends" hint="Optional" error={errors.ends_at}>
                <input {...control("ends_at")} type="datetime-local" min={startsAt || minDate} />
              </FormField>
            </>
          )}
          <FormField
            name="location"
            label={copy.location}
            error={errors.location}
            className="sm:col-span-2"
          >
            <input
              {...control("location")}
              maxLength={200}
              placeholder={copy.locationPlaceholder}
            />
          </FormField>
        </Section>

        <Section title="Description">
          <FormField
            name="summary"
            label={copy.summary}
            hint={copy.summaryHint}
            error={errors.summary}
            className="sm:col-span-2"
          >
            <textarea {...control("summary")} className={area} maxLength={800} rows={2} />
          </FormField>
          <FormField
            name="body"
            label={copy.body}
            hint={copy.bodyHint}
            error={errors.body}
            className="sm:col-span-2"
          >
            <textarea {...control("body")} className={area} maxLength={50000} rows={6} />
          </FormField>
        </Section>

        <Section title={isTender ? "Applying" : "Registration"}>
          <FormField
            name="contact"
            label={copy.contact}
            hint={copy.contactHint}
            error={errors.contact}
            className="sm:col-span-2"
          >
            <textarea {...control("contact")} className={area} maxLength={500} rows={3} />
          </FormField>
          <FormField name="link_url" label={copy.link} hint="Optional" error={errors.link_url}>
            <input {...control("link_url")} type="url" maxLength={2048} placeholder="https://" />
          </FormField>
          <FormField name="image_url" label="Image URL" hint="Optional" error={errors.image_url}>
            <input {...control("image_url")} type="url" maxLength={2048} placeholder="https://" />
          </FormField>
        </Section>

        <div className="flex justify-end border-t border-t-border pt-4">
          <button type="submit" className={wsButton.primary}>
            {pending ? "Submitting…" : "Submit for review"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-t-muted">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function FormField({
  name,
  label,
  hint,
  error,
  className,
  children,
}: {
  name: FieldName | "category";
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <label htmlFor={`submission-${name}`} className="block text-sm font-medium text-t-ink">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p
          id={`submission-${name}-hint`}
          className={`text-xs ${error ? "text-red-600" : "text-t-muted"}`}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
