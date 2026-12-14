import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EyeOff, Loader2, MessageSquare, Trash2, UserRound } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";

import {
  deleteNewsComment,
  fetchNewsComments,
  postNewsComment,
  type NewsComment,
} from "@/features/admin/api/content.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { queryKeys } from "@/shared/api/query-keys";
import { Switch } from "@/shared/components/ui/switch";
import { cn } from "@/shared/lib/utils";
import { dateFormat } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

const MAX_LENGTH = 2000;
const GUEST_NAME_KEY = "ankuaru-comment-name";

/** The name a guest last commented under, so they need not type it again. */
function savedGuestName() {
  try {
    return localStorage.getItem(GUEST_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveGuestName(name: string) {
  try {
    localStorage.setItem(GUEST_NAME_KEY, name);
  } catch {
    // Blocked storage: the name is simply not remembered.
  }
}

const when = dateFormat({
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Readers' comments under a story. Anyone can read and post them: signed-in
 * readers under their account name, guests under a name they give, and either
 * anonymously. Readers can remove their own comments.
 */
export function NewsComments({ postId }: { postId: string }) {
  const { t } = useLanguage();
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
  // Read after mount: browser storage does not exist during the server render.
  const [guestName, setGuestName] = useState("");
  const [website, setWebsite] = useState("");
  useEffect(() => setGuestName(savedGuestName()), []);
  const needsName = !signedIn && !anonymous;
  const post = useMutation({
    mutationFn: () =>
      postNewsComment(postId, {
        body: body.trim(),
        anonymous,
        ...(signedIn ? {} : { name: guestName.trim(), website }),
      }),
    onSuccess: () => {
      if (needsName) saveGuestName(guestName.trim());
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
    if (!canPost) return;
    post.mutate();
  };

  const fieldId = useId();
  const anonId = useId();
  const list = comments.data ?? [];
  const displayName = signedIn ? user?.display_name || t("comments.member") : guestName.trim();
  const canPost =
    body.trim().length >= 2 && (!needsName || guestName.trim().length >= 2) && !post.isPending;
  const nameId = useId();

  return (
    <section className="mt-12 border-t border-t-border pt-8" aria-labelledby="comments-heading">
      <h2
        id="comments-heading"
        className="flex items-center gap-2 font-display text-xl font-bold text-t-ink sm:text-2xl"
      >
        <MessageSquare className="h-5 w-5 text-t-primary" aria-hidden />
        {t("comments.title")}
        {list.length > 0 && (
          <span className="text-base font-medium text-t-muted">({list.length})</span>
        )}
      </h2>

      {status !== "unknown" && (
        <form onSubmit={submit} className="mt-5" aria-label={t("comments.add")}>
          <div className="overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-sm transition focus-within:border-t-primary/60 focus-within:ring-4 focus-within:ring-t-primary/10">
            <div className="flex items-center gap-3 px-4 pt-4 sm:px-5">
              <Avatar name={anonymous ? "" : displayName} anonymous={anonymous} />
              {signedIn || anonymous ? (
                <p className="min-w-0 truncate text-sm text-t-muted">
                  {t("comments.commentingAs")}
                  <span className="font-semibold text-t-ink">
                    {anonymous ? t("common.anonymous") : displayName}
                  </span>
                </p>
              ) : (
                <>
                  <label htmlFor={nameId} className="sr-only">
                    {t("comments.yourName")}
                  </label>
                  <input
                    id={nameId}
                    value={guestName}
                    onChange={(event) => setGuestName(event.target.value.slice(0, 60))}
                    autoComplete="name"
                    placeholder={t("comments.yourName")}
                    className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm font-semibold text-t-ink outline-none placeholder:font-normal placeholder:text-t-muted"
                  />
                </>
              )}
            </div>

            <label htmlFor={fieldId} className="sr-only">
              {t("comments.comment")}
            </label>
            <textarea
              id={fieldId}
              value={body}
              onChange={(event) => setBody(event.target.value.slice(0, MAX_LENGTH))}
              rows={3}
              placeholder={t("comments.placeholder")}
              className="block w-full resize-none border-0 bg-transparent px-4 py-3 text-[15px] leading-6 text-t-ink outline-none placeholder:text-t-muted sm:px-5"
            />

            {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
            {!signedIn && (
              <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-t-border bg-t-bg/60 px-4 py-2.5 sm:px-5">
              <label
                htmlFor={anonId}
                className="flex cursor-pointer items-center gap-2 text-sm text-t-muted"
              >
                <Switch id={anonId} checked={anonymous} onCheckedChange={setAnonymous} />
                {t("comments.hideName")}
              </label>
              <div className="flex items-center gap-3">
                {body.length > MAX_LENGTH - 200 && (
                  <span className="text-xs tabular-nums text-t-muted" aria-live="polite">
                    {MAX_LENGTH - body.length}
                  </span>
                )}
                <button
                  type="submit"
                  disabled={!canPost}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full bg-t-primary px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {post.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {t(post.isPending ? "comments.posting" : "comments.post")}
                </button>
              </div>
            </div>
          </div>

          {post.error && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {post.error.message}
            </p>
          )}
        </form>
      )}

      <div className="mt-6">
        {comments.isPending ? (
          <p className="text-sm text-t-muted">{t("comments.loading")}</p>
        ) : comments.error ? (
          <p role="alert" className="text-sm text-t-muted">
            {t("comments.failed")}
          </p>
        ) : list.length === 0 ? (
          <p className="text-sm text-t-muted">{t("comments.none")}</p>
        ) : (
          <ul className="divide-y divide-t-border">
            {list.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                deleting={remove.isPending && remove.variables === comment.id}
                onDelete={() => {
                  if (window.confirm(t("comments.confirmDelete"))) remove.mutate(comment.id);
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
  const { t } = useLanguage();
  const created = new Date(comment.created_at);
  return (
    <li className={cn("flex gap-3 py-5 first:pt-0", deleting && "opacity-50")}>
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
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span
            className={cn(
              "font-semibold",
              comment.anonymous ? "italic text-t-muted" : "text-t-ink",
            )}
          >
            {comment.anonymous ? t("common.anonymous") : comment.author}
          </span>
          {comment.guest && !comment.anonymous && (
            <span className="text-[11px] font-medium text-t-muted">{t("comments.guest")}</span>
          )}
          {comment.mine && (
            <span className="rounded-full bg-t-soft px-2 py-0.5 text-[11px] font-medium text-t-primary">
              {t("comments.you")}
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
              aria-label={t("comments.deleteYours")}
              className="ml-auto inline-flex items-center gap-1 text-xs text-t-muted transition-colors hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              {t("common.delete")}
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

/** The commenter's initial, or an icon when anonymous or no name is given yet. */
function Avatar({ name, anonymous }: { name: string; anonymous: boolean }) {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-bold",
        anonymous || !initial
          ? "bg-t-bg text-t-muted ring-1 ring-t-border"
          : "bg-t-primary/10 text-t-primary",
      )}
      aria-hidden
    >
      {anonymous ? <EyeOff className="h-4 w-4" /> : initial || <UserRound className="h-4 w-4" />}
    </span>
  );
}
