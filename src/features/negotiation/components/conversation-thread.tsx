import { Link } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  FileSignature,
  Info,
  Loader2,
  MessageSquareText,
  MoreHorizontal,
  SearchX,
  SendHorizontal,
} from "lucide-react";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { Avatar } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { inquiryProduct } from "@/features/dashboard/hooks/use-trader-desk";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import type {
  ConversationBox,
  ConversationDetail,
  ThreadMessage,
} from "@/features/negotiation/api/conversations.api";
import type { Quotation } from "@/features/negotiation/api/quotations.api";
import { AcceptDialog } from "@/features/negotiation/components/accept-dialog";
import { ConversationDetails } from "@/features/negotiation/components/conversation-details";
import { OfferBar, OfferEntry } from "@/features/negotiation/components/offer-entry";
import { OrderEntry } from "@/features/negotiation/components/order-entry";
import {
  QuotationStatusBadge,
  QuotationSummary,
} from "@/features/negotiation/components/quotation-summary";
import {
  useArchiveConversation,
  useConversation,
  useMarkThreadRead,
  useSendMessage,
  useThreadMessages,
} from "@/features/negotiation/hooks/use-conversations";
import {
  addisDay,
  formatClock,
  formatDayDivider,
  isSystemEntry,
  systemText,
} from "@/features/negotiation/lib/thread-format";
import { ApiRequestError } from "@/shared/api/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/components/ui/sheet";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

const TEXT_MAX = 4000;
/** The character count shows once a message gets close to the limit. */
const COUNT_FROM = 3600;
/** The reply box grows to about five lines (max-h-[7.5rem]), then scrolls. */
const COMPOSER_MAX = 120;
/** Runs of this many notes in a row fold into one line. */
const FOLD_FROM = 3;
/** Scrolled further than this from the newest message, the "Jump to latest" button shows. */
const AWAY_FROM = 240;

/** A message on its way: shown at once, then replaced by the saved one or marked failed. */
type PendingSend = {
  key: number;
  body: string;
  status: "sending" | "failed";
  error: string | null;
};

/** The open conversation: header, entries oldest to newest, and the reply box. */
export function ConversationThread({ id, box }: { id: string; box: ConversationBox }) {
  const { t, tx } = useLanguage();
  const { user } = useSession();
  const detail = useConversation(id);
  const messages = useThreadMessages(id);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const archive = useArchiveConversation(id);
  const send = useSendMessage(id);
  const [pending, setPending] = useState<PendingSend[]>([]);
  const nextKey = useRef(0);
  const back = { to: "/dashboard/inquiries", search: box === "archived" ? { box } : {} } as const;

  // Oldest first for reading; the API pages newest first.
  const entries = useMemo(
    () => (messages.data?.pages.flatMap((page) => page.items) ?? []).slice().reverse(),
    [messages.data],
  );
  const newestOther = useMemo(
    () => [...entries].reverse().find((entry) => entry.sender_id !== user?.id)?.id,
    [entries, user?.id],
  );

  // Where the trader had read to when the thread opened: the "New messages" line goes there.
  // Kept as first loaded, since opening the thread marks everything read.
  const [readMark, setReadMark] = useState<string | null | undefined>(undefined);
  const loaded = Boolean(detail.data);
  const lastRead = detail.data?.my_last_read_at ?? null;
  useEffect(() => {
    if (loaded) setReadMark((mark) => (mark === undefined ? lastRead : mark));
  }, [loaded, lastRead]);
  useMarkThreadRead(detail.data ? id : undefined, newestOther);

  const deliver = (key: number, body: string) => {
    setPending((list) =>
      list.map((item) => (item.key === key ? { ...item, status: "sending", error: null } : item)),
    );
    send
      .mutateAsync(body)
      .then(() => setPending((list) => list.filter((item) => item.key !== key)))
      .catch((error: Error) =>
        setPending((list) =>
          list.map((item) =>
            item.key === key ? { ...item, status: "failed", error: error.message } : item,
          ),
        ),
      );
  };
  const queue = (body: string) => {
    const key = (nextKey.current += 1);
    setPending((list) => [...list, { key, body, status: "sending", error: null }]);
    deliver(key, body);
  };

  if (detail.isPending) {
    return (
      <div className="p-5">
        <TableRowsSkeleton rows={5} label={t("msg.loadingOne")} />
      </div>
    );
  }

  if (detail.error || !detail.data) {
    const missing = detail.error instanceof ApiRequestError && detail.error.status === 404;
    return (
      <div className="p-5">
        <EmptyHint
          icon={SearchX}
          title={missing ? t("msg.notFound") : t("msg.loadFailed")}
          description={missing ? t("msg.notFoundText") : tx(detail.error?.message ?? "")}
          action={
            <Link {...back} className={emptyHintActionClass}>
              {t("msg.all")}
            </Link>
          }
        />
      </div>
    );
  }

  const conversation = detail.data;
  const name = conversation.counterpart?.name ?? t("desk.trader");
  const product =
    conversation.listing.product_name ??
    inquiryProduct({ listing_product: conversation.listing.product }) ??
    conversation.listing.reference;

  return (
    <div className="flex min-h-0 flex-1">
      <section
        aria-label={t("msg.threadWith", { name })}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        <header className="flex items-center gap-3 border-b border-t-border px-3 py-2.5 sm:px-4">
          <Link
            {...back}
            aria-label={t("msg.all")}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-t-muted hover:bg-t-bg hover:text-t-ink lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
          <Avatar name={name} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-t-ink">{name}</h2>
            {/* The listing's name reads better than its code; the code is in the details. */}
            <p className="truncate text-xs text-t-muted" title={conversation.listing.reference}>
              {conversation.my_role === "buyer" ? t("msg.youBuy") : t("msg.youSell")} · {product}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className={cn(wsButton.default, "h-8 w-8 justify-center px-0 xl:hidden")}
            aria-haspopup="dialog"
          >
            <Info className="h-4 w-4" aria-hidden />
            <span className="sr-only">{t("msg.details")}</span>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(wsButton.default, "h-8 w-8 justify-center px-0")}
                aria-label={t("msg.more")}
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="theme-digital trader-console min-w-48">
              <DropdownMenuItem
                disabled={archive.isPending}
                onSelect={() => archive.mutate(!conversation.archived)}
              >
                {conversation.archived ? (
                  <ArchiveRestore className="h-4 w-4" aria-hidden />
                ) : (
                  <Archive className="h-4 w-4" aria-hidden />
                )}
                {conversation.archived ? t("msg.unarchive") : t("msg.archive")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        {archive.error && (
          <p className="border-b border-t-border px-4 py-2 text-xs text-red-600" role="alert">
            {tx(archive.error.message)}
          </p>
        )}

        <MessageList
          conversation={conversation}
          entries={entries}
          userId={user?.id}
          counterpart={name}
          isPending={messages.isPending}
          error={messages.error}
          hasOlder={messages.hasNextPage}
          loadingOlder={messages.isFetchingNextPage}
          onOlder={() => void messages.fetchNextPage()}
          readMark={readMark ?? null}
          pending={pending}
          onRetry={(item) => deliver(item.key, item.body)}
          onDiscard={(item) => setPending((list) => list.filter((p) => p.key !== item.key))}
        />
        <OfferBar conversation={conversation} />
        <Composer id={id} userId={user?.id} role={conversation.my_role} onSend={queue} />
      </section>

      <aside
        aria-label={t("msg.details")}
        className="relative hidden w-72 shrink-0 overflow-y-auto border-l border-t-border xl:block"
      >
        <ConversationDetails conversation={conversation} />
      </aside>
      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent
          side="right"
          className="theme-digital trader-console w-[22rem] max-w-full overflow-y-auto p-0"
        >
          <SheetHeader className="border-b border-t-border px-4 py-3 text-left">
            <SheetTitle className="text-base">{t("msg.details")}</SheetTitle>
          </SheetHeader>
          <ConversationDetails conversation={conversation} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** What the thread shows in order: an entry, or a run of notes in a row. */
type ThreadItem =
  { kind: "entry"; entry: ThreadMessage } | { kind: "notes"; entries: ThreadMessage[] };

const time = (iso: string) => Date.parse(iso);

function MessageList({
  conversation,
  entries,
  userId,
  counterpart,
  isPending,
  error,
  hasOlder,
  loadingOlder,
  onOlder,
  readMark,
  pending,
  onRetry,
  onDiscard,
}: {
  conversation: ConversationDetail;
  entries: ThreadMessage[];
  userId: string | undefined;
  counterpart: string;
  isPending: boolean;
  error: Error | null;
  hasOlder: boolean;
  loadingOlder: boolean;
  onOlder: () => void;
  readMark: string | null;
  pending: PendingSend[];
  onRetry: (item: PendingSend) => void;
  onDiscard: (item: PendingSend) => void;
}) {
  const { t, tx } = useLanguage();
  const scroller = useRef<HTMLDivElement>(null);
  const newest = entries.at(-1)?.id;
  const newestSender = entries.at(-1)?.sender_id;
  const oldest = entries[0]?.id;
  const previous = useRef<{
    newest?: string | undefined;
    oldest?: string | undefined;
    height: number;
  }>({
    height: 0,
  });
  const [away, setAway] = useState(false);
  const [unseen, setUnseen] = useState(0);

  // While the reader is at the bottom, stay there as cards and fonts settle or the box resizes.
  const stick = useRef(true);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scroller.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (stick.current) element.scrollTop = element.scrollHeight;
    });
    observer.observe(element);
    if (content.current) observer.observe(content.current);
    return () => observer.disconnect();
  }, []);

  // Follow new entries at the bottom, unless the reader scrolled up to read: then a
  // button offers to jump down. Keep the place when older entries load above.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const before = previous.current;
    if (before.newest !== newest) {
      if (before.newest === undefined || stick.current || newestSender === userId) {
        element.scrollTop = element.scrollHeight;
        stick.current = true;
      } else {
        setUnseen((count) => count + 1);
      }
    } else if (before.oldest !== oldest) {
      element.scrollTop += element.scrollHeight - before.height;
    }
    previous.current = { newest, oldest, height: element.scrollHeight };
  }, [newest, oldest, newestSender, userId]);

  // A message the trader sends always brings them to the bottom.
  const pendingCount = pending.length;
  const previousPending = useRef(0);
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && pendingCount > previousPending.current) {
      element.scrollTop = element.scrollHeight;
      stick.current = true;
    }
    previousPending.current = pendingCount;
  }, [pendingCount]);

  const jumpToLatest = () => {
    const element = scroller.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
    stick.current = true;
    setUnseen(0);
  };

  const quotations = useMemo(
    () => new Map(conversation.quotations.map((quotation) => [quotation.id, quotation])),
    [conversation.quotations],
  );
  const offers = useMemo(
    () => new Map(conversation.offers.map((offer) => [offer.id, offer])),
    [conversation.offers],
  );
  const orders = useMemo(
    () => new Map(conversation.orders.map((order) => [order.id, order])),
    [conversation.orders],
  );
  // A quotation appears again each time it is edited; only its newest entry shows the full terms.
  const latestQuotationEntry = useMemo(() => {
    const latest = new Map<string, string>();
    for (const entry of entries) {
      if (entry.kind === "quotation" && entry.quotation_id)
        latest.set(entry.quotation_id, entry.id);
    }
    return latest;
  }, [entries]);

  // The first entry from the other side since the trader last read: "New messages" goes above it.
  const firstNew = useMemo(() => {
    if (!readMark) return undefined;
    const index = entries.findIndex(
      (entry) =>
        entry.sender_id && entry.sender_id !== userId && time(entry.created_at) > time(readMark),
    );
    return index > 0 ? entries[index]!.id : undefined;
  }, [entries, readMark, userId]);

  // The trader's newest text, which says "Seen" once the other side has read it.
  const seenId = useMemo(() => {
    const seenAt = conversation.counterpart_last_read_at;
    const mine = [...entries]
      .reverse()
      .find((entry) => entry.kind === "text" && entry.sender_id === userId);
    return mine && seenAt && time(seenAt) >= time(mine.created_at) ? mine.id : undefined;
  }, [entries, conversation.counterpart_last_read_at, userId]);

  // Notes in a row on one day are kept together, so a run of order updates can fold.
  const items = useMemo(() => {
    const list: ThreadItem[] = [];
    for (const entry of entries) {
      const last = list.at(-1);
      if (
        isSystemEntry(entry) &&
        last?.kind === "notes" &&
        entry.id !== firstNew &&
        addisDay(last.entries.at(-1)!.created_at) === addisDay(entry.created_at)
      ) {
        last.entries.push(entry);
      } else if (isSystemEntry(entry)) {
        list.push({ kind: "notes", entries: [entry] });
      } else {
        list.push({ kind: "entry", entry });
      }
    }
    return list;
  }, [entries, firstNew]);
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(() => new Set());
  const toggleFold = (key: string) =>
    setUnfolded((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const seenQuotation = new Set<string>();
  const renderEntry = (entry: ThreadMessage) => {
    if (entry.kind === "text") {
      const mine = entry.sender_id === userId;
      return (
        <TextBubble
          body={entry.body ?? ""}
          mine={mine}
          who={mine ? t("inq.you") : counterpart}
          footer={
            entry.id === seenId
              ? `${formatClock(entry.created_at)} · ${t("msg.seen")}`
              : formatClock(entry.created_at)
          }
        />
      );
    }
    if ((entry.kind === "offer" || entry.kind === "counter_offer") && entry.offer_id) {
      return (
        <OfferEntry
          entry={entry}
          offer={offers.get(entry.offer_id)}
          userId={userId}
          conversation={conversation}
        />
      );
    }
    if (entry.kind === "order" && entry.order_id) {
      return (
        <OrderEntry
          order={orders.get(entry.order_id)}
          at={entry.created_at}
          conversation={conversation}
        />
      );
    }
    if (entry.kind === "quotation" && entry.quotation_id) {
      const first = !seenQuotation.has(entry.quotation_id);
      seenQuotation.add(entry.quotation_id);
      return (
        <QuotationEntry
          entry={entry}
          quotation={quotations.get(entry.quotation_id)}
          latest={latestQuotationEntry.get(entry.quotation_id) === entry.id}
          first={first}
          mine={entry.sender_id === userId}
          conversation={conversation}
        />
      );
    }
    return <NoteLine entry={entry} />;
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        onScroll={(event) => {
          const element = event.currentTarget;
          const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
          stick.current = distance < 80;
          const isAway = distance > AWAY_FROM;
          if (isAway !== away) setAway(isAway);
          if (!isAway && unseen > 0) setUnseen(0);
        }}
        className="relative min-h-0 flex-1 overflow-y-auto bg-t-bg/60 px-3 py-4 sm:px-5"
        aria-live="polite"
        aria-relevant="additions"
      >
        <div ref={content}>
          {hasOlder && (
            <div className="mb-4 text-center">
              <button
                type="button"
                onClick={onOlder}
                disabled={loadingOlder}
                className={wsButton.default}
              >
                {loadingOlder && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {t("msg.older")}
              </button>
            </div>
          )}
          {isPending ? (
            <TableRowsSkeleton rows={3} label={t("msg.loadingOne")} />
          ) : error ? (
            <p className="text-center text-sm text-red-600" role="alert">
              {tx(error.message)}
            </p>
          ) : (
            <ol className="space-y-3">
              {items.map((item, index) => {
                const first = item.kind === "entry" ? item.entry : item.entries[0]!;
                const previousItem = items[index - 1];
                const previousEntry =
                  previousItem &&
                  (previousItem.kind === "entry"
                    ? previousItem.entry
                    : previousItem.entries.at(-1)!);
                const newDay =
                  !previousEntry ||
                  addisDay(previousEntry.created_at) !== addisDay(first.created_at);
                const key = first.id;
                let body: ReactNode;
                if (item.kind === "entry") {
                  body = renderEntry(item.entry);
                } else if (item.entries.length < FOLD_FROM || unfolded.has(key)) {
                  body = (
                    <div className="space-y-1.5">
                      {item.entries.map((entry) => (
                        <NoteLine key={entry.id} entry={entry} />
                      ))}
                      {item.entries.length >= FOLD_FROM && (
                        <FoldToggle onClick={() => toggleFold(key)}>
                          {t("msg.updatesHide")}
                        </FoldToggle>
                      )}
                    </div>
                  );
                } else {
                  // Only the newest of the run shows; the rest open on request.
                  body = (
                    <div className="space-y-1">
                      <FoldToggle onClick={() => toggleFold(key)}>
                        {t("msg.updatesShow", { count: item.entries.length - 1 })}
                      </FoldToggle>
                      <NoteLine entry={item.entries.at(-1)!} />
                    </div>
                  );
                }
                return (
                  <Fragment key={key}>
                    {newDay && <DayDivider iso={first.created_at} />}
                    {first.id === firstNew && (
                      <li className="flex items-center gap-3 py-1" aria-hidden>
                        <span className="h-px flex-1 bg-t-primary/40" />
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-t-primary">
                          {t("msg.newDivider")}
                        </span>
                        <span className="h-px flex-1 bg-t-primary/40" />
                      </li>
                    )}
                    <li>{body}</li>
                  </Fragment>
                );
              })}
              {pending.map((item) => (
                <li key={`pending-${item.key}`}>
                  <TextBubble
                    body={item.body}
                    mine
                    who={t("inq.you")}
                    failed={item.status === "failed"}
                    footer={
                      item.status === "sending" ? (
                        t("msg.sending")
                      ) : (
                        <span className="inline-flex flex-wrap items-center justify-end gap-x-2 text-red-600">
                          <span role="alert">
                            {t("msg.failed")}
                            {item.error ? ` · ${tx(item.error)}` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRetry(item)}
                            className="font-medium underline-offset-2 hover:underline"
                          >
                            {t("msg.retry")}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDiscard(item)}
                            className="text-t-muted underline-offset-2 hover:underline"
                          >
                            {t("msg.discard")}
                          </button>
                        </span>
                      )
                    }
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      {(away || unseen > 0) && (
        <button
          type="button"
          onClick={jumpToLatest}
          className="absolute bottom-3 left-1/2 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 rounded-full border border-t-border bg-t-surface px-3 text-xs font-medium text-t-ink shadow-md hover:bg-t-bg"
        >
          <ArrowDown className="h-3.5 w-3.5" aria-hidden />
          {unseen > 0 ? t("msg.newDivider") : t("msg.jumpLatest")}
        </button>
      )}
    </div>
  );
}

function DayDivider({ iso }: { iso: string }) {
  const { t } = useLanguage();
  return (
    <li className="flex justify-center py-1" aria-hidden>
      <span className="rounded-full bg-t-surface px-3 py-0.5 text-[11px] font-medium text-t-muted ring-1 ring-inset ring-t-border">
        {formatDayDivider(iso, t)}
      </span>
    </li>
  );
}

function NoteLine({ entry }: { entry: ThreadMessage }) {
  const { t } = useLanguage();
  return (
    <p className="mx-auto max-w-md text-center text-xs text-t-muted">
      {systemText(entry.body, t)} · {formatClock(entry.created_at)}
    </p>
  );
}

function FoldToggle({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <p className="text-center">
      <button
        type="button"
        onClick={onClick}
        className="text-[11px] font-medium text-t-primary underline-offset-2 hover:underline"
      >
        {children}
      </button>
    </p>
  );
}

function TextBubble({
  body,
  mine,
  who,
  footer,
  failed = false,
}: {
  body: string;
  mine: boolean;
  who: string;
  footer: ReactNode;
  failed?: boolean;
}) {
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div className="max-w-[85%] sm:max-w-[70%]">
        <p className="sr-only">{who}</p>
        <p
          className={cn(
            "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-6",
            mine
              ? "rounded-br-md bg-t-primary text-white"
              : "rounded-bl-md border border-t-border bg-t-surface text-t-ink",
            failed && "opacity-60",
          )}
        >
          {body}
        </p>
        <p className={cn("mt-1 text-[11px] text-t-muted", mine && "text-right")}>{footer}</p>
      </div>
    </div>
  );
}

function QuotationEntry({
  entry,
  quotation,
  latest,
  first,
  mine,
  conversation,
}: {
  entry: ThreadMessage;
  quotation: Quotation | undefined;
  latest: boolean;
  first: boolean;
  mine: boolean;
  conversation: ConversationDetail;
}) {
  const { t } = useLanguage();
  const [accepting, setAccepting] = useState(false);
  const heading = first
    ? mine
      ? t("msg.q.youSent")
      : t("msg.q.theySent")
    : mine
      ? t("msg.q.youUpdated")
      : t("msg.q.theyUpdated");

  if (!quotation || !latest) {
    return (
      <p className="mx-auto flex max-w-md items-center justify-center gap-1.5 text-center text-xs text-t-muted">
        <FileSignature className="h-3.5 w-3.5" aria-hidden />
        {heading} · {formatClock(entry.created_at)}
      </p>
    );
  }

  const buyer = conversation.my_role === "buyer";
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <article className="w-full max-w-md rounded-xl border border-t-border bg-t-surface p-4 shadow-sm">
        <header className="mb-3 flex flex-wrap items-center gap-2">
          <FileSignature className="h-4 w-4 text-t-primary" aria-hidden />
          <h3 className="min-w-0 flex-1 text-sm font-semibold text-t-ink">{heading}</h3>
          <QuotationStatusBadge status={quotation.status} />
        </header>
        <QuotationSummary terms={quotation} />
        <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-t-border pt-3">
          <span className="text-xs text-t-muted">
            {t("msg.q.version", { version: quotation.version })} · {formatClock(entry.created_at)}
          </span>
          {buyer && (quotation.status === "submitted" || quotation.status === "shortlisted") && (
            <button
              type="button"
              onClick={() => setAccepting(true)}
              className={cn(wsButton.primary, "h-8 bg-t-cta")}
            >
              {t("accept.button")}
            </button>
          )}
          {buyer ? (
            <Link
              to="/dashboard/iois/$listingId/quotations"
              params={{ listingId: conversation.listing.id }}
              className="text-sm font-medium text-t-primary hover:underline"
            >
              {t("msg.q.review")}
            </Link>
          ) : (
            <Link
              to="/explore/offers/$postId"
              params={{ postId: conversation.listing.id }}
              className="text-sm font-medium text-t-primary hover:underline"
            >
              {t("msg.q.manage")}
            </Link>
          )}
        </footer>
      </article>
      {accepting && (
        <AcceptDialog
          target={{ kind: "quotation", quotation }}
          counterpart={quotation.seller_name ?? t("desk.trader")}
          inConversation
          open
          onOpenChange={setAccepting}
        />
      )}
    </div>
  );
}

/** Unsent text per conversation, kept for this browser tab so switching threads loses nothing. */
const DRAFTS = "ankuaru-drafts";

function readDrafts(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFTS) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function saveDraft(key: string, body: string) {
  try {
    const drafts = readDrafts();
    if (body.trim()) drafts[key] = body;
    else delete drafts[key];
    sessionStorage.setItem(DRAFTS, JSON.stringify(drafts));
  } catch {
    // Storage full or blocked: the draft only lives while the page is open.
  }
}

/** Touch keyboards have no easy Shift+Enter, so there Enter starts a new line. */
const isTouch = () =>
  typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;

const QUICK_REPLIES: Record<"buyer" | "seller", MessageKey[]> = {
  buyer: [
    "msg.qr.available",
    "msg.qr.sample",
    "msg.qr.bestPrice",
    "msg.qr.delivery",
    "msg.qr.thanks",
  ],
  seller: [
    "msg.qr.yesAvailable",
    "msg.qr.sendQuote",
    "msg.qr.quantity",
    "msg.qr.where",
    "msg.qr.thanks",
  ],
};

/** Enter sends and Shift+Enter starts a new line (on touch screens Enter is a new line). */
function Composer({
  id,
  userId,
  role,
  onSend,
}: {
  id: string;
  userId: string | undefined;
  role: "buyer" | "seller";
  onSend: (body: string) => void;
}) {
  const { t } = useLanguage();
  const draftKey = `${userId ?? ""}:${id}`;
  const [body, setBody] = useState(() =>
    typeof window === "undefined" ? "" : (readDrafts()[draftKey] ?? ""),
  );
  const [focused, setFocused] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const trimmed = body.trim();
  const canSend = trimmed.length > 0 && trimmed.length <= TEXT_MAX;

  useEffect(() => saveDraft(draftKey, body), [draftKey, body]);

  // Grow with the text up to a few lines; a scrollbar appears only past that.
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = "auto";
    // scrollHeight leaves out the borders, which the box's height includes.
    const borders = element.offsetHeight - element.clientHeight;
    const wanted = element.scrollHeight + borders;
    element.style.height = `${Math.min(wanted, COMPOSER_MAX)}px`;
    element.style.overflowY = wanted > COMPOSER_MAX ? "auto" : "hidden";
  }, [body]);
  const showCount = body.length > COUNT_FROM;
  const showHint = focused && !isTouch();

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setBody("");
  };

  return (
    <form
      className="border-t border-t-border bg-t-surface p-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-t-muted hover:bg-t-bg hover:text-t-ink"
              aria-label={t("msg.quick")}
              title={t("msg.quick")}
            >
              <MessageSquareText className="h-5 w-5" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side="top"
            className="theme-digital trader-console w-72"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              field.current?.focus();
            }}
          >
            <DropdownMenuLabel className="text-xs font-medium text-t-muted">
              {t("msg.quick")}
            </DropdownMenuLabel>
            {QUICK_REPLIES[role].map((key) => (
              <DropdownMenuItem
                key={key}
                onSelect={() =>
                  setBody((current) => (current.trim() ? `${current.trimEnd()} ${t(key)}` : t(key)))
                }
              >
                {t(key)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t("msg.compose")}</span>
          <textarea
            ref={field}
            rows={1}
            value={body}
            maxLength={TEXT_MAX}
            onChange={(event) => setBody(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing &&
                !isTouch()
              ) {
                event.preventDefault();
                submit();
              }
            }}
            enterKeyHint={isTouch() ? "enter" : "send"}
            placeholder={t("msg.composePlaceholder")}
            className="block max-h-[7.5rem] w-full resize-none overflow-y-hidden rounded-lg border border-t-border bg-t-bg/40 px-3 py-2 text-sm text-t-ink transition-colors placeholder:text-t-muted hover:border-t-ink/20 focus:border-t-ink/30 focus:bg-t-surface focus:outline-none"
          />
        </label>
        <button type="submit" disabled={!canSend} className={cn(wsButton.primary, "h-10 shrink-0")}>
          <SendHorizontal className="h-4 w-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">{t("msg.send")}</span>
        </button>
      </div>
      {/* The keyboard hint shows while typing on a keyboard; the count near the limit. */}
      {(showHint || showCount) && (
        <p className="mt-1.5 flex justify-between gap-2 pl-12 text-[11px] text-t-muted">
          {showHint && <span className="hidden sm:inline">{t("msg.composeHint")}</span>}
          {showCount && (
            <span className="ml-auto">
              {body.length}/{TEXT_MAX}
            </span>
          )}
        </p>
      )}
    </form>
  );
}
