import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, Loader2, MessageSquare, Trash2, UserRound } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import {
  deleteNewsComment,
  fetchNewsComments,
  postNewsComment,
  type NewsComment,
} from "@/features/admin/api/content.api";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { useSession } from "@/features/auth/hooks/use-session";
import { queryKeys } from "@/shared/api/query-keys";
import { Switch } from "@/shared/components/ui/switch";
import { cn } from "@/shared/lib/utils";

const MAX_LENGTH = 2000;

const when = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Readers' comments under a story. Anyone can read them; signed-in readers can
 * comment under their name or anonymously, and remove their own comments.
 */
export function NewsComments({ postId }: { postId: string }) {
  const queryClient = useQueryClient();
  const { status, user } = useSession();
  const signedIn = status === "signed-in";
  const key = queryKeys.content.newsComments(postId);
  const comments = useQuery({
    queryKey: [...key, signedIn ? "member" : "guest"],
    queryFn: () => fetchNewsComments(postId),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const post = useMutation({
    mutationFn: () => postNewsComment(postId, { body: body.trim(), anonymous }),
    onSuccess: () => {
      setBody("");
      void refresh();
    },
  });
  const remove = useMutation({
    mutationFn: deleteNewsComment,
    onSuccess: () => void refresh(),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (body.trim().length < 2 || post.isPending) return;
    post.mutate();
  };

  const fieldId = useId();
  const anonId = useId();
  const list = comments.data ?? [];
  const displayName = user?.display_name || "your name";

  return (
    <section className="mt-12 border-t border-t-border pt-8" aria-labelledby="comments-heading">
      <h2
        id="comments-heading"
        className="flex items-center gap-2 font-display text-xl font-bold text-t-ink sm:text-2xl"
      >
        <MessageSquare className="h-5 w-5 text-t-primary" aria-hidden />
        Comments
        {list.length > 0 && (
          <span className="text-base font-medium text-t-muted">({list.length})</span>
        )}
      </h2>

      {signedIn ? (
        <form
          onSubmit={submit}
          className="mt-5 rounded-2xl border border-t-border bg-t-surface p-4 sm:p-5"
        >
          <label htmlFor={fieldId} className="text-sm font-semibold text-t-ink">
            Add a comment
          </label>
          <textarea
            id={fieldId}
            value={body}
            onChange={(event) => setBody(event.target.value.slice(0, MAX_LENGTH))}
            rows={3}
            placeholder="Share your view on this story…"
            className="mt-2 w-full resize-y rounded-xl border border-t-border bg-t-bg px-3 py-2.5 text-sm text-t-ink outline-none placeholder:text-t-muted focus:border-t-primary focus:ring-2 focus:ring-t-primary/20"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Switch id={anonId} checked={anonymous} onCheckedChange={setAnonymous} />
              <label htmlFor={anonId} className="cursor-pointer text-sm text-t-ink">
                Post anonymously
                <span className="block text-xs text-t-muted">
                  {anonymous ? "Your name will be hidden." : `Shown as ${displayName}.`}
                </span>
              </label>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-t-muted" aria-live="polite">
                {body.length > MAX_LENGTH - 200 ? `${MAX_LENGTH - body.length} left` : ""}
              </span>
              <button
                type="submit"
                disabled={body.trim().length < 2 || post.isPending}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-t-primary px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {post.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Post comment
              </button>
            </div>
          </div>
          {post.error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {post.error.message}
            </p>
          )}
        </form>
      ) : (
        <p className="mt-5 rounded-2xl bg-t-soft/60 px-4 py-4 text-sm text-t-ink">
          <SignInLink className="font-semibold text-t-primary hover:underline">Sign in</SignInLink>{" "}
          to join the conversation. You can choose to comment anonymously.
        </p>
      )}

      <div className="mt-6">
        {comments.isPending ? (
          <p className="text-sm text-t-muted">Loading comments…</p>
        ) : comments.error ? (
          <p role="alert" className="text-sm text-t-muted">
            Comments could not be loaded right now.
          </p>
        ) : list.length === 0 ? (
          <p className="text-sm text-t-muted">No comments yet. Be the first to share your view.</p>
        ) : (
          <ul className="space-y-4">
            {list.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                deleting={remove.isPending && remove.variables === comment.id}
                onDelete={() => {
                  if (window.confirm("Delete this comment?")) remove.mutate(comment.id);
                }}
              />
            ))}
          </ul>
        )}
        {remove.error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {remove.error.message}
          </p>
        )}
      </div>
    </section>
  );
}

function CommentItem({
  comment,
  deleting,
  onDelete,
}: {
  comment: NewsComment;
  deleting: boolean;
  onDelete: () => void;
}) {
  const created = new Date(comment.created_at);
  return (
    <li className={cn("flex gap-3", deleting && "opacity-50")}>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-bold",
          comment.anonymous ? "bg-t-bg text-t-muted" : "bg-t-primary/10 text-t-primary",
        )}
        aria-hidden
      >
        {comment.anonymous ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          comment.author.charAt(0).toUpperCase() || <UserRound className="h-4 w-4" />
        )}
      </span>
      <div className="min-w-0 flex-1 rounded-2xl bg-t-surface px-4 py-3 ring-1 ring-t-border">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span
            className={cn(
              "font-semibold",
              comment.anonymous ? "italic text-t-muted" : "text-t-ink",
            )}
          >
            {comment.author}
          </span>
          {comment.mine && (
            <span className="rounded-full bg-t-soft px-2 py-0.5 text-[11px] font-medium text-t-primary">
              You
            </span>
          )}
          <time dateTime={comment.created_at} className="text-xs text-t-muted">
            {Number.isNaN(created.getTime()) ? "" : when.format(created)}
          </time>
          {comment.mine && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              aria-label="Delete your comment"
              className="ml-auto inline-flex items-center gap-1 text-xs text-t-muted transition-colors hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              Delete
            </button>
          )}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-t-ink/90">
          {comment.body}
        </p>
      </div>
    </li>
  );
}
