import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardList, Home, PlusCircle, Search, User } from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { cn } from "@/shared/lib/utils";

/** Mobile marketplace navigation: Home · Market · Post · Listings · Account. */
const tabs = [
  { to: "/" as const, label: "Home", icon: Home, match: ["/"] },
  {
    to: "/explore/offers" as const,
    label: "Market",
    icon: Search,
    match: ["/explore", "/explore/offers"],
  },
  { to: "/post" as const, label: "Post", icon: PlusCircle, match: ["/post"] },
  {
    to: "/dashboard/iois" as const,
    label: "Listings",
    icon: ClipboardList,
    match: ["/dashboard/iois"],
  },
  {
    to: "/dashboard/profile" as const,
    label: "Account",
    icon: User,
    match: ["/login", "/dashboard/profile"],
  },
];

export function MobileTabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = useSession();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-t-border/80 bg-t-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      aria-label="Primary"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const isAccount = tab.label === "Account";
          const label = isAccount && user ? "Profile" : tab.label;
          const Icon = tab.icon;
          const active =
            tab.match.length > 0 &&
            tab.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
          const className = cn(
            "ank-btn flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold",
            active ? "text-t-primary" : "text-t-muted",
          );

          return (
            <li key={tab.label}>
              {tab.to === "/post" ? (
                <PostAuthLink className={className}>
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                  {tab.label}
                </PostAuthLink>
              ) : isAccount && !user ? (
                // Signed out: sign in in the modal, then open the profile.
                <SignInLink next="/dashboard/profile" className={className}>
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                  {label}
                </SignInLink>
              ) : (
                <Link
                  to={tab.to}
                  preload="intent"
                  className={className}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
