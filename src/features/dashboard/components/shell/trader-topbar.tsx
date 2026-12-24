import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  BellRing,
  Eye,
  Megaphone,
  ChevronDown,
  ClipboardList,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Store,
  Sun,
  UserRound,
} from "lucide-react";
import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";

import type { AccountUser } from "@/features/auth/lib/session";
import { Avatar } from "@/features/dashboard/components/ui/workspace";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import {
  useMarkNotificationRead,
  useNotifications,
} from "@/features/dashboard/hooks/use-notifications";
import {
  counterpartName,
  inquiryProduct,
  useMyInquiries,
  useMyListingRows,
} from "@/features/dashboard/hooks/use-trader-desk";
import { useMarketplaceTheme } from "@/features/marketplace/hooks/use-marketplace-theme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";
import {
  isDealNotification,
  notificationTitle,
} from "@/features/negotiation/lib/notification-title";
import { useLanguage } from "@/shared/i18n/use-language";
import { LanguageMenu } from "@/shared/components/layout/language-menu";

const iconButton =
  "relative grid h-9 w-9 shrink-0 place-items-center rounded-md text-t-muted hover:bg-t-bg hover:text-t-ink";

/** Search, theme switch, notifications (inquiries and listing alerts) and the account menu. */
export function TraderTopbar({
  user,
  onOpenMenu,
  onSignOut,
}: {
  user: AccountUser | null;
  onOpenMenu: () => void;
  onSignOut: () => void;
}) {
  const { t, language } = useLanguage();
  const { dark, toggleTheme } = useMarketplaceTheme();
  const { inquiries } = useMyInquiries();
  const fresh = inquiries.filter(
    (inquiry) => inquiry.seller_id === user?.id && inquiry.status === "New",
  );
  const { data: notifications, unread_count: unreadAlerts } = useNotifications();
  const markRead = useMarkNotificationRead();
  const alertMatches = notifications.filter((item) => !item.read_at).slice(0, 5);
  const badge = fresh.length + unreadAlerts;

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-t-border bg-t-surface px-4 sm:px-6">
      <button
        type="button"
        className={`${iconButton} md:hidden`}
        aria-label={t("dash.openMenu")}
        onClick={onOpenMenu}
      >
        <Menu className="h-5 w-5" />
      </button>

      <WorkspaceSearch userId={user?.id} />

      <div className="ml-auto flex items-center gap-1">
        <LanguageMenu
          compact
          className="h-9 rounded-md px-2.5 text-t-muted hover:bg-t-bg hover:text-t-ink"
          contentClassName="theme-digital trader-console"
        />
        <button
          type="button"
          role="switch"
          aria-checked={dark}
          aria-label={t("dash.darkMode")}
          onClick={toggleTheme}
          className="mr-1 hidden h-6 w-11 items-center rounded-full bg-t-border p-0.5 transition-colors aria-checked:bg-t-primary sm:inline-flex"
        >
          <span
            className={cn(
              "grid h-5 w-5 place-items-center rounded-full bg-white text-amber-500 shadow transition-transform",
              dark && "translate-x-5 text-t-primary",
            )}
          >
            {dark ? (
              <Moon className="h-3 w-3" aria-hidden />
            ) : (
              <Sun className="h-3 w-3" aria-hidden />
            )}
          </span>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger
            className={iconButton}
            aria-label={badge ? t("dash.notificationsNew", { count: badge }) : t("dash.notifications")}
          >
            <Bell className="h-4 w-4" />
            {badge > 0 && (
              <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-medium leading-none text-white">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="theme-digital trader-console w-80 p-0">
            <DropdownMenuLabel className="border-b border-t-border px-4 py-3 text-sm font-semibold text-t-ink">
              {t("dash.notifications")}
            </DropdownMenuLabel>
            {alertMatches.map((item) => (
              <DropdownMenuItem key={item.id} asChild className="rounded-none px-4 py-3">
                <Link
                  to={
                    item.kind === "order_updated" && item.order_id
                      ? "/dashboard/orders/$orderId"
                      : item.kind === "quotations_waiting" && item.listing_id
                        ? "/dashboard/iois/$listingId/quotations"
                        : item.inquiry_id
                          ? "/dashboard/inquiries/$inquiryId"
                          : item.kind === "resource_access"
                            ? "/dashboard/my-resources"
                            : item.kind === "announcement"
                              ? "/dashboard/announcements"
                              : item.kind === "listing_viewed"
                                ? "/dashboard/iois"
                                : item.listing_id
                                  ? "/explore/offers/$postId"
                                  : "/dashboard/alerts"
                  }
                  params={
                    item.kind === "order_updated" && item.order_id
                      ? { orderId: item.order_id }
                      : item.kind === "quotations_waiting" && item.listing_id
                        ? { listingId: item.listing_id }
                        : item.inquiry_id
                          ? { inquiryId: item.inquiry_id }
                          : item.kind !== "listing_viewed" && item.listing_id
                            ? { postId: item.listing_id }
                            : {}
                  }
                  search={
                    item.kind === "listing_viewed" && item.listing_id
                      ? { listing: item.listing_id }
                      : {}
                  }
                  onClick={() => markRead.mutate(item.id)}
                  className="flex items-start gap-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-t-primary/10 text-t-primary">
                    {item.kind === "announcement" ? (
                      <Megaphone className="h-4 w-4" aria-hidden />
                    ) : item.kind === "listing_viewed" ? (
                      <Eye className="h-4 w-4" aria-hidden />
                    ) : (
                      <BellRing className="h-4 w-4" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-t-ink">
                      {notificationTitle(item, language, t)}
                    </span>
                    <span className="block truncate text-xs text-t-muted">
                      {item.body ? (
                        <>
                          {/* Written in English by the server; marked so screen readers read it as English. */}
                          <span lang={language !== "en" && isDealNotification(item) ? "en" : undefined}>
                            {item.body}
                          </span>
                          {" · "}
                        </>
                      ) : (
                        ""
                      )}
                      {formatDashDate(item.created_at)}
                    </span>
                  </span>
                </Link>
              </DropdownMenuItem>
            ))}
            {fresh.length === 0 && alertMatches.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-t-muted">{t("dash.caughtUp")}</p>
            ) : (
              fresh.slice(0, 5).map((inquiry) => (
                <DropdownMenuItem key={inquiry.id} asChild className="rounded-none px-4 py-3">
                  <Link
                    to="/dashboard/inquiries/$inquiryId"
                    params={{ inquiryId: inquiry.id }}
                    className="flex items-start gap-3"
                  >
                    <Avatar name={counterpartName(inquiry, user?.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-t-ink">
                        {t("dash.sentInquiry", { name: counterpartName(inquiry, user?.id) })}
                      </span>
                      <span className="block truncate text-xs text-t-muted">
                        {inquiryProduct(inquiry) ?? inquiry.listing_reference} ·{" "}
                        {formatDashDate(inquiry.created_at)}
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator className="m-0" />
            <DropdownMenuItem asChild className="justify-center rounded-none py-2.5">
              <Link to="/dashboard/inquiries" className="text-sm text-t-primary">
                {t("dash.viewAllInquiries")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="justify-center rounded-none py-2.5">
              <Link to="/dashboard/alerts" className="text-sm text-t-primary">
                {t("dash.manageAlerts")}
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t("dash.account")}
            className="ml-1 flex h-10 items-center gap-2 rounded-md pl-1 pr-2 hover:bg-t-bg"
          >
            <Avatar name={user?.display_name ?? "Trader"} className="bg-t-primary text-white" />
            <span className="hidden max-w-36 truncate text-sm text-t-ink lg:block">
              {user?.display_name}
            </span>
            <ChevronDown className="hidden h-4 w-4 text-t-muted lg:block" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="theme-digital trader-console w-60">
            <DropdownMenuLabel className="font-normal">
              <p className="truncate text-sm font-semibold text-t-ink">{user?.display_name}</p>
              <p className="truncate text-xs text-t-muted">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/dashboard/profile">
                <UserRound className="h-4 w-4" aria-hidden /> {t("header.profile")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/explore/offers">
                <Store className="h-4 w-4" aria-hidden /> {t("dash.browseMarket")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={toggleTheme} className="sm:hidden">
              {dark ? (
                <Sun className="h-4 w-4" aria-hidden />
              ) : (
                <Moon className="h-4 w-4" aria-hidden />
              )}
              {dark ? t("dash.lightMode") : t("dash.darkMode")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSignOut}>
              <LogOut className="h-4 w-4" aria-hidden /> {t("common.signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

/**
 * One box for everything: matching listings and inquiries appear grouped
 * under the field as you type; Enter searches the whole market.
 */
function WorkspaceSearch({ userId }: { userId: string | undefined }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { rows } = useMyListingRows();
  const { inquiries } = useMyInquiries();
  const needle = query.trim().toLocaleLowerCase();

  const results = useMemo(() => {
    if (!needle) return { listings: [], inquiries: [] };
    const has = (...values: (string | null | undefined)[]) =>
      values.some((value) => value?.toLocaleLowerCase().includes(needle));
    return {
      listings: rows.filter((row) => has(row.reference, row.product)).slice(0, 4),
      inquiries: inquiries
        .filter((inquiry) =>
          has(
            inquiry.listing_reference,
            inquiryProduct(inquiry),
            inquiry.buyer_name,
            inquiry.seller_name,
            inquiry.message,
          ),
        )
        .slice(0, 4),
    };
  }, [needle, rows, inquiries]);

  const searchMarket = (event: FormEvent) => {
    event.preventDefault();
    setOpen(false);
    const q = query.trim();
    void navigate({ to: "/explore/offers", search: q ? { q } : {} });
  };
  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const showPanel = open && needle.length > 0;

  return (
    <form
      role="search"
      onSubmit={searchMarket}
      className="relative hidden md:block"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
        aria-hidden
      />
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        aria-label={t("dash.search")}
        aria-expanded={showPanel}
        aria-controls={listId}
        placeholder={t("dash.searchPlaceholder")}
        className="h-9 w-72 rounded-md border border-t-border bg-t-bg pl-9 pr-3 text-sm text-t-ink outline-none transition placeholder:text-t-muted focus:border-t-primary focus:bg-t-surface focus:ring-2 focus:ring-t-primary/15 lg:w-96"
      />
      {showPanel && (
        <div
          id={listId}
          className="absolute left-0 top-full z-40 mt-1 w-full overflow-hidden rounded-lg border border-t-border bg-t-surface py-1 shadow-lg"
        >
          <ResultGroup title={t("dash.nav.myListings")} empty={results.listings.length === 0}>
            {results.listings.map((row) => (
              <ResultLink
                key={row.id}
                to="/dashboard/iois"
                search={{ listing: row.id }}
                icon={ClipboardList}
                title={row.reference}
                detail={row.product}
                onPick={close}
              />
            ))}
          </ResultGroup>
          <ResultGroup title={t("dash.nav.inquiries")} empty={results.inquiries.length === 0}>
            {results.inquiries.map((inquiry) => (
              <ResultLink
                key={inquiry.id}
                to="/dashboard/inquiries/$inquiryId"
                params={{ inquiryId: inquiry.id }}
                icon={MessageSquare}
                title={counterpartName(inquiry, userId)}
                detail={[inquiry.listing_reference, inquiryProduct(inquiry)]
                  .filter(Boolean)
                  .join(" · ")}
                onPick={close}
              />
            ))}
          </ResultGroup>
          <p className="px-3 pb-1.5 pt-1 text-[11px] uppercase tracking-wide text-t-muted">
            {t("dash.market")}
          </p>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-t-ink hover:bg-t-bg focus:bg-t-bg focus:outline-none"
          >
            <Store className="h-4 w-4 text-t-muted" aria-hidden />
            {t("dash.searchMarketFor", { query: query.trim() })}
          </button>
        </div>
      )}
    </form>
  );
}

function ResultGroup({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: ReactNode;
}) {
  if (empty) return null;
  return (
    <div className="border-b border-t-border pb-1">
      <p className="px-3 pb-1.5 pt-1.5 text-[11px] uppercase tracking-wide text-t-muted">{title}</p>
      {children}
    </div>
  );
}

function ResultLink({
  to,
  params,
  search,
  icon: Icon,
  title,
  detail,
  onPick,
}: {
  to: string;
  params?: Record<string, string>;
  search?: Record<string, string>;
  icon: typeof Store;
  title: string;
  detail: string;
  onPick: () => void;
}) {
  return (
    <Link
      to={to}
      {...(params ? { params } : {})}
      search={search ?? {}}
      onClick={onPick}
      className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-t-bg focus:bg-t-bg focus:outline-none"
    >
      <Icon className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-t-ink">{title}</span>
      <span className="max-w-[50%] truncate text-xs text-t-muted">{detail}</span>
    </Link>
  );
}
