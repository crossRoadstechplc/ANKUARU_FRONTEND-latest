import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";

import { signOut } from "@/features/auth/api/auth.api";
import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { useSignedIn } from "@/features/auth/hooks/use-session";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { useLanguage } from "@/shared/i18n/use-language";

type MobileNavProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const signedIn = useSignedIn();
  const { t } = useLanguage();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="theme-digital w-[min(100%,20rem)] border-t-border bg-t-surface text-t-ink"
      >
        <SheetHeader>
          <SheetTitle className="font-display text-xl text-t-primary">ankuaru</SheetTitle>
          <SheetDescription className="text-t-muted">{t("mobileNav.description")}</SheetDescription>
        </SheetHeader>
        <nav className="mt-6 flex flex-col gap-1" aria-label={t("mobileNav.label")}>
          {[
            { to: "/" as const, label: "nav.home" as const },
            { to: "/explore/offers" as const, label: "nav.market" as const },
            { to: "/news" as const, label: "nav.news" as const },
            { to: "/tenders" as const, label: "nav.tenders" as const },
            { to: "/events" as const, label: "nav.events" as const },
            { to: "/forex" as const, label: "nav.forex" as const },
            { to: "/resources" as const, label: "nav.resources" as const },
          ].map((link) => (
            <Link
              key={link.label}
              to={link.to}
              onClick={() => onOpenChange(false)}
              className="ank-btn rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-t-ink hover:bg-t-bg"
            >
              {t(link.label)}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              openPostListing();
            }}
            className="ank-btn rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-t-primary hover:bg-t-bg"
          >
            + {t("nav.post")}
          </button>
        </nav>
        <div className="mt-6 border-t border-t-border pt-6">
          {signedIn ? (
            <div className="grid gap-2">
              <Link
                to="/dashboard"
                onClick={() => onOpenChange(false)}
                className="ank-btn flex min-h-12 items-center justify-center rounded-xl bg-t-primary px-4 text-sm font-bold text-white"
              >
                {t("mobileNav.dashboard")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  void signOut();
                  onOpenChange(false);
                }}
                className="ank-btn flex min-h-12 items-center justify-center gap-2 rounded-xl border border-t-border px-4 text-sm font-semibold"
              >
                <LogOut className="h-4 w-4" aria-hidden /> {t("header.signOut")}
              </button>
            </div>
          ) : (
            <SignInLink
              onClick={() => onOpenChange(false)}
              className="ank-btn flex min-h-12 items-center justify-center rounded-xl bg-t-primary px-4 text-sm font-bold text-white"
            >
              {t("header.signIn")}
            </SignInLink>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
