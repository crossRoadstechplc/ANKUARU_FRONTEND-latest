import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ClipboardCheck,
  Handshake,
  LogOut,
  Mail,
  Menu,
  Moon,
  PanelLeft,
  Search,
  ShieldCheck,
  Store,
  Sun,
} from "lucide-react";

import { currentNav } from "@/features/admin/components/shell/admin-nav";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useNavBadges } from "@/features/admin/hooks/use-nav-badges";
import { STAFF_ROLE_LABELS, type StaffRole } from "@/features/admin/lib/roles";
import { useMarketplaceTheme } from "@/features/marketplace/hooks/use-marketplace-theme";
import type { AccountUser } from "@/features/auth/lib/session";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { useLanguage } from "@/shared/i18n/use-language";
import { LanguageMenu } from "@/shared/components/layout/language-menu";
import { formatNumber } from "@/shared/i18n/translate";
const iconButton =
  "grid h-9 w-9 shrink-0 place-items-center rounded-lg text-t-muted transition-colors hover:bg-t-bg hover:text-t-ink";

/** The top bar: menu toggle and breadcrumb; search, theme, alerts and the account menu. */
export function AdminTopbar({
  user,
  onOpenMenu,
  onToggleSidebar,
  onOpenSearch,
  onSignOut,
}: {
  user: AccountUser | null;
  onOpenMenu: () => void;
  onToggleSidebar: () => void;
  onOpenSearch: () => void;
  onSignOut: () => void;
}) {
  const { t } = useLanguage();
  const { dark, toggleTheme } = useMarketplaceTheme();
  const role = user?.account_role;
  const roleLabel =
    role && role in STAFF_ROLE_LABELS ? STAFF_ROLE_LABELS[role as StaffRole] : t("adm.staff");
  const initials = (user?.display_name ?? "A")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center gap-3 border-b border-t-border bg-t-surface px-3 sm:px-5">
      <button
        type="button"
        className={`${iconButton} md:hidden`}
        aria-label={t("dash.openMenu")}
        onClick={onOpenMenu}
      >
        <Menu className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        className={`${iconButton} hidden md:grid`}
        aria-label={t("adm.toggleSidebar")}
        onClick={onToggleSidebar}
      >
        <PanelLeft className="h-[18px] w-[18px]" />
      </button>
      <Breadcrumb />

      <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className="mr-1 hidden h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-t-border bg-t-bg pl-3 pr-1.5 text-sm text-t-muted transition-colors hover:border-t-primary/40 hover:text-t-ink sm:flex"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden />
          <span className="flex-1 truncate text-left">{t("adm.searchPagesActionsOrUsers")}</span>
          <kbd className="rounded-md bg-t-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-t-muted">
            Ctrl K
          </kbd>
        </button>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t("common.search")}
          className={`${iconButton} sm:hidden`}
        >
          <Search className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <LanguageMenu
          compact
          className="h-9 rounded-lg px-2.5 text-t-muted hover:bg-t-bg hover:text-t-ink"
          contentClassName="theme-digital"
        />
        <button
          type="button"
          role="switch"
          aria-checked={dark}
          aria-label={t("dash.darkMode")}
          onClick={toggleTheme}
          className={iconButton}
        >
          {dark ? (
            <Sun className="h-[18px] w-[18px]" aria-hidden />
          ) : (
            <Moon className="h-[18px] w-[18px]" aria-hidden />
          )}
        </button>
        <Notifications />

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t("dash.nav.account")}
            className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-t-primary text-xs font-bold text-[var(--t-on-primary)] ring-offset-2 ring-offset-t-surface transition-shadow hover:ring-2 hover:ring-t-primary/30"
          >
            {initials}
          </DropdownMenuTrigger>
          {/* Who is signed in, and as what: the menu shows only what this role allows. */}
          <span className="hidden min-w-0 text-left text-xs leading-tight lg:block">
            <span className="block max-w-40 truncate font-semibold text-t-ink">
              {user?.display_name}
            </span>
            <span className="block text-t-muted">{roleLabel}</span>
          </span>
          <DropdownMenuContent align="end" className="theme-digital admin-console w-60">
            <DropdownMenuLabel className="font-normal">
              <p className="truncate text-sm font-semibold text-t-ink">{user?.display_name}</p>
              <p className="truncate text-xs text-t-muted">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/">
                <Store className="h-4 w-4" aria-hidden /> View marketplace
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSignOut}>
              <LogOut className="h-4 w-4" aria-hidden /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

/** Where the page sits in the menu, e.g. "Catalog / Products". */
function Breadcrumb() {
  const { t, tx } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const page = currentNav(pathname);
  const isHome = !page || page.item.to === "/admin";
  const groupLink =
    page && page.group.items.length > 1 && page.group.items[0]!.to !== page.item.to
      ? page.group.items[0]!.to
      : null;
  return (
    <nav aria-label={t("crumb.label")} className="hidden min-w-0 sm:block">
      <ol className="flex items-center gap-2 text-sm text-t-muted">
        {isHome ? (
          <li aria-current="page" className="text-t-ink">
            {t("dash.navLabel")}
          </li>
        ) : (
          <>
            {page.group.items.length > 1 && (
              <li className="flex items-center gap-2">
                {groupLink ? (
                  <Link to={groupLink} className="truncate hover:text-t-primary">
                    {tx(page.group.label)}
                  </Link>
                ) : (
                  <span className="truncate">{tx(page.group.label)}</span>
                )}
                <span aria-hidden>/</span>
              </li>
            )}
            <li aria-current="page" className="truncate text-t-ink">
              {tx(page.item.label)}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}

/** Work waiting for this admin, as a bell with a count and a short list. */
function Notifications() {
  const { t } = useLanguage();
  const badges = useNavBadges();
  const { can } = useAdminAccess();
  const items = [
    can("kyc.review") && {
      to: "/admin/verification",
      icon: ShieldCheck,
      count: badges.kyc,
      label: t("adm.kycRequestsWaitingForReview"),
    },
    can("moderation.manage") && {
      to: "/admin/moderation",
      icon: ClipboardCheck,
      count: badges.approvals,
      label: t("adm.listingsWaitingForApproval"),
    },
    can("moderation.manage") && {
      to: "/admin/offers",
      icon: Handshake,
      count: badges.offers,
      label: t("adm.offersWaitingForReview"),
    },
    can("moderation.manage") && {
      to: "/admin/offers/inquiries",
      icon: Handshake,
      count: badges.inquiries,
      label: t("adm.inquiriesWaitingForReview"),
    },
    can("users.manage") && {
      to: "/admin/messages",
      icon: Mail,
      count: badges.messages,
      label: t("adm.newContactMessages"),
    },
  ].filter((item): item is Exclude<typeof item, false> => Boolean(item));
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={`${iconButton} relative`}
        aria-label={
          total
            ? t("adm.notificationsCount", { count: formatNumber(total) })
            : t("adm.noNotifications")
        }
      >
        <Bell className="h-4 w-4" aria-hidden />
        {total > 0 && (
          <span
            className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--t-cta)] ring-2 ring-t-surface"
            aria-hidden
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="theme-digital admin-console w-64">
        <DropdownMenuLabel className="text-xs font-semibold text-t-muted">
          {total ? t("adm.waitingCount", { count: formatNumber(total) }) : t("adm.allCaughtUp")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.map(({ to, icon: Icon, count, label }) => (
          <DropdownMenuItem key={to} asChild>
            <Link to={to} className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
              <span className="flex-1 text-sm">{label}</span>
              <span className="text-xs font-semibold tabular-nums text-t-muted">{count}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
