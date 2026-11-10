import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Search, User } from "lucide-react";
import { useEffect, useState } from "react";

import { MobileNav } from "@/shared/components/layout/mobile-nav";
import { BrandLogo } from "@/shared/components/layout/brand-logo";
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
import { parseMarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";
import {
  LANGUAGE_SWITCH_ENABLED,
  useDocumentLanguage,
  useLanguage,
} from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

export function SiteHeader({
  containerClassName,
  variant = "default",
  onDark = false,
}: {
  containerClassName?: string;
  variant?: "default" | "marketplace";
  /** The header starts transparent over a dark hero and turns solid once the page scrolls. */
  onDark?: boolean;
} = {}) {
  const marketplace = variant === "marketplace";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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
  const { pathname, search } = useRouterState({ select: (s) => s.location });
  const homeMode =
    pathname === "/" ? parseMarketplaceMode((search as { mode?: unknown }).mode) : undefined;
  const exploreIntent = pathname.startsWith("/explore")
    ? parseMarketplaceMode((search as { intent?: unknown }).intent)
    : undefined;
  const buyActive = homeMode === "buy" || exploreIntent === "sell";
  const sellActive = homeMode === "sell" || exploreIntent === "buy";
  const isMarket = pathname.startsWith("/explore") && !buyActive && !sellActive;
  const navLinkClass = (active = false) =>
    cn(
      "whitespace-nowrap px-4 text-sm font-medium transition-colors",
      marketplace
        ? "inline-flex h-[60px] items-center border-b-2"
        : cn("ank-btn rounded-full", large ? "py-2" : "py-1.5"),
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
            "relative mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-12",
            large ? "h-[60px]" : "h-14",
            containerClassName,
          )}
        >
          <BrandLogo onDark={overHero} large={large} />

          {/* Browsing links are for signed-in traders; visitors see the logo and Sign in. */}
          {signedIn && (
            <nav
              className={cn(
                "absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex",
                marketplace ? "top-0" : "top-1/2 -translate-y-1/2",
              )}
              aria-label="Primary"
            >
              <Link
                to="/"
                search={{ mode: "buy" }}
                aria-current={buyActive ? "page" : undefined}
                className={navLinkClass(buyActive)}
              >
                {t("nav.buy")}
              </Link>
              <Link
                to="/"
                search={{ mode: "sell" }}
                aria-current={sellActive ? "page" : undefined}
                className={navLinkClass(sellActive)}
              >
                {t("nav.sell")}
              </Link>
              <Link
                to="/explore/offers"
                aria-current={isMarket ? "page" : undefined}
                className={navLinkClass(isMarket)}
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
            </nav>
          )}

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {LANGUAGE_SWITCH_ENABLED && (
              <div
                role="group"
                aria-label={t("header.language")}
                className={cn(
                  "flex items-center rounded-full p-1 text-xs font-bold",
                  large ? "h-10" : "h-9",
                  roundButtonClass,
                )}
              >
                {(
                  [
                    { id: "en", label: "EN", name: "English" },
                    { id: "am", label: "አማ", name: "አማርኛ (Amharic)" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    lang={option.id}
                    aria-pressed={language === option.id}
                    aria-label={option.name}
                    title={option.name}
                    onClick={() => setLanguage(option.id)}
                    className={cn(
                      "h-full min-w-8 rounded-full px-2 transition-colors sm:min-w-9 sm:px-2.5",
                      language === option.id
                        ? overHero
                          ? "bg-white text-t-deep"
                          : "bg-t-primary text-white"
                        : overHero
                          ? "text-white/85 hover:text-white"
                          : "text-t-muted hover:text-t-ink",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
            {/* Search is for signed-in traders, like the market it searches. */}
            {signedIn && (
              <button
                type="button"
                aria-label={t("header.search")}
                title="Search (Ctrl+K)"
                onClick={() => setSearchOpen(true)}
                className={cn(
                  "ank-btn grid place-items-center rounded-full",
                  large ? "h-10 w-10" : "h-9 w-9",
                  roundButtonClass,
                )}
              >
                <Search className="h-[18px] w-[18px]" aria-hidden />
              </button>
            )}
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
              <Link
                to="/login"
                className={cn(accountButtonClass, roundButtonClass)}
                aria-label={t("header.signIn")}
              >
                {accountIcon}
                <span className="hidden whitespace-nowrap sm:inline">{t("header.signIn")}</span>
              </Link>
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
      </header>

      <MobileNav open={mobileOpen} onOpenChange={setMobileOpen} />
      {signedIn && <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />}
    </>
  );
}
