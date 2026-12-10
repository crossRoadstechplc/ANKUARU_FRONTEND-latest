import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  User,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { MobileNav } from "@/shared/components/layout/mobile-nav";
import { BrandLogo, type BrandSection } from "@/shared/components/layout/brand-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/api/auth.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMarketplaceTheme } from "@/features/marketplace/hooks/use-marketplace-theme";
import { SearchDialog } from "@/features/marketplace/components/search/search-dialog";
import {
  LANGUAGE_SWITCH_ENABLED,
  LANGUAGES,
  useDocumentLanguage,
  useLanguage,
} from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** The "Discover" dropdown: site sections beyond listings. */
const DISCOVER_LINKS = [
  {
    to: "/events",
    label: "nav.events",
    text: "Trade fairs, cuppings and meetups",
  },
  { to: "/tenders", label: "nav.tenders", text: "Open tenders and procurement calls" },
  { to: "/forex", label: "nav.forex", text: "Today's bank exchange rates" },
  {
    to: "/resources",
    label: "nav.resources",
    text: "Guides, standards and documents",
  },
  { to: "/about", label: "nav.about", text: "Who we are and how to reach us" },
] as const;

export function SiteHeader({
  containerClassName,
  variant = "default",
  onDark = false,
  belowBar,
}: {
  containerClassName?: string;
  /** A strip under the header bar that stays with it, e.g. the exchange-rate ticker. */
  belowBar?: ReactNode;
  variant?: "default" | "marketplace";
  /** The header starts transparent over a dark hero and turns solid once the page scrolls. */
  onDark?: boolean;
} = {}) {
  const marketplace = variant === "marketplace";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Discover opens on hover (and still on click / keyboard). A short delay before
  // closing lets the pointer cross the gap between the button and the menu.
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const discoverClose = useRef<number | undefined>(undefined);
  const openDiscover = () => {
    window.clearTimeout(discoverClose.current);
    setDiscoverOpen(true);
  };
  const closeDiscoverSoon = () => {
    window.clearTimeout(discoverClose.current);
    discoverClose.current = window.setTimeout(() => setDiscoverOpen(false), 160);
  };
  useEffect(() => () => window.clearTimeout(discoverClose.current), []);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // White text over the hero; the regular solid bar everywhere else.
  const overHero = onDark && !marketplace && !scrolled;
  // The landing page and the marketplace pages keep the original, roomier header.
  const large = onDark || marketplace;
  const { user } = useSession();
  const signedIn = user !== null;
  const { language, setLanguage, t } = useLanguage();
  const currentLanguage = LANGUAGES.find((option) => option.id === language) ?? LANGUAGES[0]!;
  useDocumentLanguage();
  // Ctrl+K / ⌘K opens search from anywhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!signedIn) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [signedIn]);
  useMarketplaceTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const homeActive = pathname === "/";
  // Named after the logo on the pages of these sections.
  const section: BrandSection | null = pathname.startsWith("/explore")
    ? { label: t("nav.market"), to: "/explore/offers" }
    : pathname.startsWith("/events")
      ? { label: t("nav.events"), to: "/events" }
      : pathname.startsWith("/tenders")
        ? { label: t("nav.tenders"), to: "/tenders" }
        : pathname.startsWith("/resources")
          ? { label: t("nav.resources"), to: "/resources" }
          : null;
  const marketActive = pathname.startsWith("/explore");
  const moreActive = ["/events", "/tenders", "/forex", "/resources"].some((path) =>
    pathname.startsWith(path),
  );
  const navLinkClass = (active = false) =>
    cn(
      "inline-flex items-center whitespace-nowrap px-3 text-sm font-medium transition-colors xl:px-4",
      marketplace ? "h-[68px] border-b-2" : cn("ank-btn rounded-full", large ? "py-2" : "py-1.5"),
      marketplace
        ? active
          ? "border-t-primary text-t-primary"
          : "border-transparent text-t-ink hover:text-t-primary"
        : overHero
          ? active
            ? "bg-white/20 text-white"
            : "text-white/90 hover:bg-white/10 hover:text-white"
          : active
            ? "bg-t-soft text-t-primary"
            : "text-t-ink/80 hover:bg-t-soft hover:text-t-primary",
    );
  const roundButtonClass = overHero
    ? "bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md hover:bg-white/25"
    : "bg-t-surface text-t-ink ring-1 ring-t-border hover:bg-t-bg";
  const accountButtonClass = cn(
    "ank-btn inline-flex items-center gap-2 rounded-full text-sm font-semibold",
    large ? "h-10 p-1 sm:pr-4" : "h-9 p-1 sm:pr-3.5",
  );
  const accountIcon = (
    <span
      className={cn(
        "grid place-items-center rounded-full",
        large ? "h-8 w-8" : "h-7 w-7",
        overHero ? "bg-white text-t-deep" : "bg-t-deep text-white",
      )}
    >
      <User className={large ? "h-[17px] w-[17px]" : "h-4 w-4"} strokeWidth={1.7} aria-hidden />
    </span>
  );

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300",
          marketplace
            ? "border-b border-t-border/60 bg-t-surface"
            : overHero
              ? "border-b border-transparent bg-gradient-to-b from-black/35 to-transparent bg-origin-border"
              : "border-b border-t-border/70 bg-t-surface/95 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.25)] backdrop-blur-md",
        )}
      >
        <div
          className={cn(
            "page-container relative flex items-center justify-between gap-4 lg:gap-8",
            large ? "h-[68px]" : "h-16",
            containerClassName,
          )}
        >
          <BrandLogo nav onDark={overHero} large={large} section={section} />

          {/* Home, the marketplace (all listings) and insights are open to everyone. */}
          <nav
            className={cn(
              "hidden flex-1 items-center justify-center gap-1 lg:flex xl:gap-2",
              marketplace && "self-stretch",
            )}
            aria-label="Primary"
          >
            <Link
              to="/"
              aria-current={homeActive ? "page" : undefined}
              className={navLinkClass(homeActive)}
            >
              {t("nav.home")}
            </Link>
            <Link
              to="/explore/offers"
              aria-current={marketActive ? "page" : undefined}
              className={navLinkClass(marketActive)}
            >
              {t("nav.market")}
            </Link>
            <Link
              to="/news"
              aria-current={pathname === "/news" ? "page" : undefined}
              className={navLinkClass(pathname === "/news")}
            >
              {t("nav.insights")}
            </Link>
            <DropdownMenu open={discoverOpen} onOpenChange={setDiscoverOpen} modal={false}>
              <DropdownMenuTrigger
                className={cn(navLinkClass(moreActive || discoverOpen), "outline-none")}
                aria-current={moreActive ? "page" : undefined}
                onPointerEnter={(e) => e.pointerType === "mouse" && openDiscover()}
                onPointerLeave={(e) => e.pointerType === "mouse" && closeDiscoverSoon()}
              >
                {t("nav.more")}
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="center"
                sideOffset={10}
                onPointerEnter={openDiscover}
                onPointerLeave={closeDiscoverSoon}
                className="theme-digital w-[340px] overflow-hidden rounded-2xl border-t-border/70 bg-t-surface p-0 shadow-[0_24px_48px_-16px_rgba(15,23,42,0.28)]"
              >
                <div className="grid gap-0.5 p-2">
                  {DISCOVER_LINKS.map(({ to, label, text }) => (
                    <DropdownMenuItem
                      key={to}
                      asChild
                      className="group/item relative cursor-pointer rounded-xl px-3 py-2.5 focus:bg-t-soft data-[highlighted]:bg-t-soft"
                    >
                      <Link to={to} onClick={() => setDiscoverOpen(false)}>
                        <span
                          aria-hidden
                          className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-t-primary opacity-0 transition-opacity group-data-[highlighted]/item:opacity-100"
                        />
                        <span className="grid min-w-0 flex-1 gap-0.5">
                          <span className="text-sm font-semibold text-t-ink group-data-[highlighted]/item:text-t-primary">
                            {t(label)}
                          </span>
                          <span className="text-xs leading-4 text-t-muted">{text}</span>
                        </span>
                        <ArrowRight
                          aria-hidden
                          className="h-4 w-4 shrink-0 -translate-x-1 text-t-primary opacity-0 transition-all group-data-[highlighted]/item:translate-x-0 group-data-[highlighted]/item:opacity-100"
                        />
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            {LANGUAGE_SWITCH_ENABLED && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  aria-label={`${t("header.language")}: ${currentLanguage.name}`}
                  title={t("header.language")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3 text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-t-primary",
                    large ? "h-10" : "h-9",
                    roundButtonClass,
                  )}
                >
                  <Languages className="h-4 w-4" aria-hidden />
                  <span lang={currentLanguage.id}>{currentLanguage.label}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="theme-digital min-w-[200px] rounded-xl border-t-border/70 bg-t-surface p-1"
                >
                  {LANGUAGES.map((option) => (
                    <DropdownMenuItem
                      key={option.id}
                      lang={option.id}
                      onSelect={() => setLanguage(option.id)}
                      aria-current={language === option.id ? "true" : undefined}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm",
                        language === option.id ? "font-semibold text-t-primary" : "text-t-ink",
                      )}
                    >
                      {option.name}
                      {language === option.id && <Check className="h-4 w-4" aria-hidden />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {/* Opens the posting modal for everyone; guests sign in only when they post. */}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => openPostListing()}
              className={cn(
                "ank-btn hidden items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold sm:inline-flex",
                large ? "h-10" : "h-9",
                overHero
                  ? "bg-white text-t-deep hover:bg-white/90"
                  : "bg-t-primary text-white hover:bg-t-primary/90",
              )}
            >
              <Plus className="h-4 w-4" aria-hidden />
              {t("nav.post")}
            </button>
            {signedIn ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(accountButtonClass, roundButtonClass)}
                  aria-label="My account"
                >
                  {accountIcon}
                  <span className="hidden whitespace-nowrap sm:inline">{t("header.account")}</span>
                  <ChevronDown className="hidden h-4 w-4 sm:block" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="theme-digital w-52">
                  <DropdownMenuLabel className="truncate text-xs font-medium text-t-muted">
                    Signed in · {user?.display_name}
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard/iois">
                      <LayoutDashboard className="h-4 w-4" aria-hidden /> {t("header.dashboard")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard/profile">
                      <User className="h-4 w-4" aria-hidden /> {t("header.profile")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void signOut()}>
                    <LogOut className="h-4 w-4" aria-hidden /> {t("header.signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <SignInLink
                className={cn(accountButtonClass, roundButtonClass)}
                aria-label={t("header.signIn")}
              >
                {accountIcon}
                <span className="hidden whitespace-nowrap sm:inline">{t("header.signIn")}</span>
              </SignInLink>
            )}
            <button
              type="button"
              className={cn(
                "ank-btn grid place-items-center rounded-full lg:hidden",
                large ? "h-10 w-10" : "h-9 w-9",
                roundButtonClass,
              )}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-haspopup="dialog"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        </div>
        {belowBar}
      </header>

      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} />
      {signedIn && <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />}
    </>
  );
}
