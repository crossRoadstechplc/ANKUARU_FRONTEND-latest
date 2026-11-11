import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import {
  fetchMyContentSubmissions,
  submitContent,
  type ContentSubmissionInput,
} from "@/features/dashboard/api/content-submissions.api";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { formatNewsDate, newsCategories } from "@/features/marketplace/data/news";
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
      setNotice(`“${created.title}” was submitted for admin review. It will appear publicly only after approval.`);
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
            <button type="button" className={wsButton.default} disabled={submissions.isFetching} onClick={() => void submissions.refetch()}>Refresh</button>
            <button type="button" className={wsButton.primary} onClick={() => { create.reset(); setOpen(true); }}>Submit {label}</button>
          </>
        }
      />
      {notice && <p role="status" className="mb-4 rounded-lg border border-t-border bg-t-soft p-4 text-sm text-t-ink">{notice}</p>}
      {submissions.error ? (
        <p role="alert" className="text-sm text-red-600">{submissions.error.message}</p>
      ) : submissions.isPending ? (
        <LoadingRegion label={`Loading your ${label}s`} className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </LoadingRegion>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-t-border p-8 text-center text-t-muted">No {label}s submitted yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-lg border border-t-border bg-t-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-t-ink">{item.title}</h2>
                <span className="rounded-md border border-t-border bg-t-bg px-2 py-1 text-xs font-semibold text-t-ink">{item.status}</span>
              </div>
              <p className="mt-2 text-sm text-t-muted">{item.summary}</p>
              <p className="mt-3 text-xs text-t-muted">Submitted {formatNewsDate(item.created_at)} · {item.source}</p>
              {item.status === "Pending Review" && <p className="mt-3 text-sm text-t-muted">Awaiting admin review. This {label} is not public yet.</p>}
              {item.status === "Rejected" && <p className="mt-3 text-sm text-t-muted">This submission was not approved. You can submit a revised {label} for review.</p>}
              {item.status === "Draft" && <p className="mt-3 text-sm text-t-muted">Held as a draft by an admin. This {label} is not public.</p>}
              {item.status === "Published" && (kind === "Tender" ? (
                <Link to="/tenders/$tenderId" params={{ tenderId: item.id }} className={`${wsButton.link} mt-3`}>View published tender</Link>
              ) : (
                <Link to="/events/$eventId" params={{ eventId: item.id }} className={`${wsButton.link} mt-3`}>View published event</Link>
              ))}
            </article>
          ))}
        </div>
      )}
      <Dialog open={open} onOpenChange={(next) => { if (!create.isPending) setOpen(next); }}>
        <DialogContent className="theme-digital max-h-[90dvh] max-w-2xl overflow-y-auto border-t-border bg-t-surface text-t-ink">
          <DialogHeader>
            <DialogTitle>Submit {label}</DialogTitle>
            <DialogDescription>An admin will check your submission before publishing it.</DialogDescription>
          </DialogHeader>
          <SubmissionForm kind={kind} pending={create.isPending} error={create.error} onSubmit={(input) => create.mutate(input)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

function SubmissionForm({ kind, pending, error, onSubmit }: {
  kind: ContentSubmissionInput["kind"];
  pending: boolean;
  error: Error | null;
  onSubmit: (input: ContentSubmissionInput) => void;
}) {
  const [validation, setValidation] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    if (text("title").length < 3 || text("summary").length < 10 || text("body").length < 10 || text("source").length < 2) {
      setValidation("Enter a title (at least 3 characters), a source (at least 2), and a summary and details (at least 10 each).");
      return;
    }
    setValidation("");
    onSubmit({ kind, title: text("title"), summary: text("summary"), body: text("body"), source: text("source"), category: text("category") as ContentSubmissionInput["category"], image_url: text("image_url") || null });
  };
  const field = `${wsInput} w-full`;
  return (
    <form onSubmit={submit} className="space-y-4">
      {(validation || error) && <p role="alert" className="text-sm text-red-600">{validation || error?.message}</p>}
      <fieldset disabled={pending} className="space-y-4 disabled:opacity-60">
        <label className="block space-y-1 text-sm font-medium">Title<input name="title" required minLength={3} maxLength={200} className={field} /></label>
        <label className="block space-y-1 text-sm font-medium">Category
          <select name="category" className={field} defaultValue="Market">{newsCategories.filter((category) => category !== "All").map((category) => <option key={category}>{category}</option>)}</select>
        </label>
        <label className="block space-y-1 text-sm font-medium">Organization / source<input name="source" required minLength={2} maxLength={120} className={field} /></label>
        <label className="block space-y-1 text-sm font-medium">Summary<textarea name="summary" required minLength={10} maxLength={800} rows={3} className={`${field} h-auto py-2`} /></label>
        <label className="block space-y-1 text-sm font-medium">Details
          <textarea name="body" required minLength={10} maxLength={50000} rows={7} aria-describedby="submission-details-hint" className={`${field} h-auto py-2`} />
        </label>
        <p id="submission-details-hint" className="text-xs text-t-muted">{kind === "Tender" ? "Include requirements, the submission deadline, and how suppliers should apply." : "Include the event date, location, and registration or contact details."}</p>
        <label className="block space-y-1 text-sm font-medium">Image URL (optional)<input name="image_url" type="url" maxLength={2048} placeholder="https://" className={field} /></label>
        <button type="submit" className={wsButton.primary}>{pending ? "Submitting…" : "Submit for review"}</button>
      </fieldset>
    </form>
  );
}
