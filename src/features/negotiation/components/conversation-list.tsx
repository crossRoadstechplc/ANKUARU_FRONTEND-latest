import { Link } from "@tanstack/react-router";
import { MessageSquare, Search } from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { Avatar, Segmented } from "@/features/dashboard/components/ui/workspace";
import { wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { counterpartName, inquiryProduct } from "@/features/dashboard/hooks/use-trader-desk";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import type { Conversation, ConversationBox } from "@/features/negotiation/api/conversations.api";
import type { OrderStatus } from "@/features/negotiation/api/orders.api";
import type { QuotationStatus } from "@/features/negotiation/api/quotations.api";
import { OrderStatusBadge } from "@/features/negotiation/components/order-status";
import { QuotationStatusBadge } from "@/features/negotiation/components/quotation-summary";
import {
  entryPreview,
  formatEntryTime,
  isSystemEntry,
} from "@/features/negotiation/lib/thread-format";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

export type RoleFilter = "all" | "buyer" | "seller";

/** The left column: inbox or archive, a search, and one row per conversation. */
export function ConversationList({
  box,
  onBox,
  search,
  onSearch,
  role,
  onRole,
  conversations,
  isPending,
  error,
  selectedId,
}: {
  box: ConversationBox;
  onBox: (box: ConversationBox) => void;
  search: string;
  onSearch: (value: string) => void;
  role: RoleFilter;
  onRole: (role: RoleFilter) => void;
  conversations: Conversation[];
  isPending: boolean;
  error: Error | null;
  selectedId: string | undefined;
}) {
  const { t, tx } = useLanguage();
  const { user } = useSession();
  const shown = conversations.filter((item) => role === "all" || item.my_role === role);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="space-y-2 border-b border-t-border p-3">
        <label className="relative block">
          <span className="sr-only">{t("msg.search")}</span>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={t("msg.searchPlaceholder")}
            maxLength={80}
            className={`${wsInput} w-full pl-8`}
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            label={t("msg.boxes")}
            value={box}
            onChange={onBox}
            options={[
              { value: "inbox", label: t("msg.inbox") },
              { value: "archived", label: t("msg.archived") },
            ]}
          />
          <Segmented
            label={t("msg.roleFilter")}
            value={role}
            onChange={onRole}
            options={[
              { value: "all", label: t("msg.role.all") },
              { value: "buyer", label: t("msg.role.buyer") },
              { value: "seller", label: t("msg.role.seller") },
            ]}
          />
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto">
        {isPending ? (
          <div className="p-4">
            <TableRowsSkeleton rows={5} label={t("msg.loading")} />
          </div>
        ) : error ? (
          <p className="p-6 text-center text-sm font-medium text-red-600" role="alert">
            {tx(error.message)}
          </p>
        ) : shown.length === 0 ? (
          conversations.length === 0 && !search && box === "inbox" ? (
            <div className="p-4">
              <EmptyHint
                icon={MessageSquare}
                title={t("msg.none")}
                description={t("msg.noneText")}
                action={
                  <Link to="/explore/offers" className={emptyHintActionClass}>
                    {t("dash.browseMarket")}
                  </Link>
                }
              />
            </div>
          ) : (
            <p className="p-8 text-center text-sm text-t-muted">
              {box === "archived" && conversations.length === 0 && !search
                ? t("msg.noneArchived")
                : t("msg.noMatch")}
            </p>
          )
        ) : (
          <ul aria-label={box === "inbox" ? t("msg.inbox") : t("msg.archived")}>
            {shown.map((conversation) => (
              <ConversationRow
                key={conversation.id}
                conversation={conversation}
                userId={user?.id}
                box={box}
                selected={conversation.id === selectedId}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ConversationRow({
  conversation,
  userId,
  box,
  selected,
}: {
  conversation: Conversation;
  userId: string | undefined;
  box: ConversationBox;
  selected: boolean;
}) {
  const { t } = useLanguage();
  const name = counterpartName(conversation, userId);
  const unread = conversation.unread_count ?? 0;
  const product =
    inquiryProduct(conversation) ?? conversation.listing_reference ?? t("inq.listing");
  // Notes about the order or quotation are summed up by the badge; the preview shows
  // what a person last wrote, falling back to the note when nobody has written yet.
  const last = conversation.last_entry;
  const entry =
    last && isSystemEntry(last) && conversation.last_text
      ? { ...conversation.last_text, kind: "text" }
      : last;
  const preview = entry
    ? `${entry.sender_id === userId ? `${t("inq.you")}: ` : ""}${entryPreview(entry, t)}`
    : conversation.message;
  return (
    <li className="border-b border-t-border last:border-b-0">
      <Link
        to="/dashboard/inquiries/$inquiryId"
        params={{ inquiryId: conversation.id }}
        search={box === "archived" ? { box } : {}}
        aria-current={selected ? "page" : undefined}
        className={cn(
          "flex gap-3 px-3 py-3 transition-colors hover:bg-t-bg focus-visible:bg-t-bg focus-visible:outline-none",
          unread > 0 && !selected && "bg-t-primary/[0.04]",
          selected && "bg-t-soft hover:bg-t-soft",
        )}
      >
        <Avatar name={name} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-sm text-t-ink",
                unread > 0 ? "font-semibold" : "font-medium",
              )}
            >
              {name}
            </span>
            <span className="shrink-0 text-xs text-t-muted">
              {formatEntryTime(conversation.last_message_at ?? conversation.created_at)}
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-xs text-t-muted">
            <span className="truncate">
              {conversation.my_role === "buyer" ? t("msg.youBuy") : t("msg.youSell")} · {product}
            </span>
          </span>
          <span className="mt-1 flex items-center gap-2">
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-xs",
                unread > 0 ? "font-medium text-t-ink" : "text-t-muted",
              )}
            >
              {preview}
            </span>
            {/* Where the deal stands now: its order once agreed, else its quotation. */}
            {conversation.order_status ? (
              <OrderStatusBadge status={conversation.order_status as OrderStatus} />
            ) : conversation.quotation_status ? (
              <QuotationStatusBadge status={conversation.quotation_status as QuotationStatus} />
            ) : null}
            {unread > 0 && (
              <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-t-primary px-1.5 text-[11px] font-medium leading-none text-white">
                {formatNumber(unread)}
                <span className="sr-only"> {t("msg.unreadSr")}</span>
              </span>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}
