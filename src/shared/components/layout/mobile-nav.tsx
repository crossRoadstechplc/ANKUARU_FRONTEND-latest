import { Link } from "@tanstack/react-router";
import { LogOut, X } from "lucide-react";

import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { signOut } from "@/features/auth/api/auth.api";
import { useSignedIn } from "@/features/auth/hooks/use-session";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";

type MobileNavProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const signedIn = useSignedIn();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="theme-digital w-[min(100%,20rem)] border-t-border bg-t-surface text-t-ink"
      >
        <SheetHeader>
          <SheetTitle className="font-display text-xl text-t-primary">ankuaru</SheetTitle>
          <SheetDescription className="text-t-muted">Find your next trade action</SheetDescription>
        </SheetHeader>
        <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile">
          {[
            { to: "/" as const, label: "Home" },
            { to: "/" as const, label: "Buy", search: { mode: "buy" as const }, member: true },
            { to: "/" as const, label: "Sell", search: { mode: "sell" as const }, member: true },
            { to: "/explore/offers" as const, label: "Marketplace", member: true },
            {
              to: "/explore/offers" as const,
              label: "Sell offers",
              search: { intent: "sell" as const },
              member: true,
            },
            {
              to: "/explore/offers" as const,
              label: "Buy requests",
              search: { intent: "buy" as const },
              member: true,
            },
            { to: "/admin/login" as const, label: "Admin sign in" },
            { to: "/news" as const, label: "News", member: true },
          ]
            // Browsing links appear once the trader has signed in, matching the header.
            .filter((link) => signedIn || !("member" in link))
            .map((link) => (
              <Link
                key={link.label}
                to={link.to}
                {...("search" in link ? { search: link.search } : {})}
                onClick={() => onOpenChange(false)}
                className="ank-btn rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-t-ink hover:bg-t-bg"
              >
                {link.label}
              </Link>
            ))}
          <PostAuthLink
            onClick={() => onOpenChange(false)}
            className="ank-btn rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-t-ink hover:bg-t-bg"
          >
            Post a listing
          </PostAuthLink>
          <a
            href="/#how-it-works"
            onClick={() => onOpenChange(false)}
            className="ank-btn rounded-xl px-3 py-3.5 text-left text-sm font-semibold text-t-ink hover:bg-t-bg"
          >
            How it works
          </a>
        </nav>
        <div className="mt-6 border-t border-t-border pt-6">
          {signedIn ? (
            <div className="grid gap-2">
              <Link
                to="/dashboard"
                onClick={() => onOpenChange(false)}
                className="ank-btn flex min-h-12 items-center justify-center rounded-xl bg-t-primary px-4 text-sm font-bold text-white"
              >
                My dashboard
              </Link>
              <button
                type="button"
                onClick={() => {
                  void signOut();
                  onOpenChange(false);
                }}
                className="ank-btn flex min-h-12 items-center justify-center gap-2 rounded-xl border border-t-border px-4 text-sm font-semibold"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={() => onOpenChange(false)}
              className="ank-btn flex min-h-12 items-center justify-center rounded-xl bg-t-primary px-4 text-sm font-bold text-white"
            >
              Sign in
            </Link>
          )}
          <Link
            to="/themes"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-t-primary"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-3.5 w-3.5" /> Theme explorer
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
