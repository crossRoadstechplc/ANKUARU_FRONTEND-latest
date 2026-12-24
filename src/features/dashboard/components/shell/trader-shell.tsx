import { useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import type { AccountUser } from "@/features/auth/lib/session";
import { useTraderUiStore } from "@/features/dashboard/stores/trader-ui-store";
import { PathBreadcrumbs } from "@/shared/components/layout/breadcrumbs";
import { Sheet, SheetContent, SheetTitle } from "@/shared/components/ui/sheet";
import { useHydrated } from "@/shared/lib/persisted-store";
import { cn } from "@/shared/lib/utils";

import { TraderSidebar } from "./trader-sidebar";
import { TraderTopbar } from "./trader-topbar";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * The trader workspace in an Ant Design layout: a docked, collapsible sider on
 * the left, a fixed header and the page on a grey canvas.
 */
export function TraderShell({
  user,
  onSignOut,
  children,
}: {
  user: AccountUser | null;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  useHydrated(useTraderUiStore);
  const collapsed = useTraderUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useTraderUiStore((state) => state.toggleSidebar);
  const [menuOpen, setMenuOpen] = useState(false);
  // Messages fills the window and its title says where you are; the trail would only take height.
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const crumbs = !pathname.startsWith("/dashboard/inquiries");

  return (
    <div className="theme-digital trader-console flex min-h-dvh bg-t-bg font-sans text-t-ink antialiased">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 transition-[width] duration-200 md:block",
          collapsed ? "w-20" : "w-[220px]",
        )}
      >
        <TraderSidebar collapsed={collapsed} onToggle={toggleSidebar} />
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="theme-digital trader-console w-64 border-0 p-0">
          <SheetTitle className="sr-only">{t("dash.shellNav")}</SheetTitle>
          <TraderSidebar onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TraderTopbar user={user} onOpenMenu={() => setMenuOpen(true)} onSignOut={onSignOut} />
        <main id="main-content" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
          {crumbs && <PathBreadcrumbs className="mb-4" />}
          {children}
        </main>
      </div>
    </div>
  );
}
