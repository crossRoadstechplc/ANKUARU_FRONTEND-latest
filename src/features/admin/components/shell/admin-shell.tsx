import { useState, type ReactNode } from "react";

import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import type { AccountUser } from "@/features/auth/lib/session";
import { Sheet, SheetContent, SheetTitle } from "@/shared/components/ui/sheet";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { useHydrated } from "@/shared/lib/persisted-store";
import { cn } from "@/shared/lib/utils";

import { AdminCommandMenu } from "./admin-command-menu";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopbar } from "./admin-topbar";
import { useLanguage } from "@/shared/i18n/use-language";

/** The admin console: the area rail and page menu, a top bar and the current page. */
export function AdminShell({
  user,
  onSignOut,
  children,
}: {
  user: AccountUser | null;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  useHydrated(useAdminUiStore);
  const collapsed = useAdminUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useAdminUiStore((state) => state.toggleSidebar);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="theme-digital admin-console flex min-h-dvh bg-t-bg font-sans text-t-ink antialiased">
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 transition-[width] duration-200 md:block",
            // The icon rail alone, or the rail and the current area's pages.
            // Tablets get the rail only; the page menu joins it from laptop width.
            collapsed ? "w-16" : "w-16 lg:w-64",
          )}
        >
          <AdminSidebar collapsed={collapsed} docked />
        </aside>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="theme-digital admin-console w-64 border-0 p-0">
            <SheetTitle className="sr-only">{t("adm.adminNavigation")}</SheetTitle>
            <AdminSidebar onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar
            user={user}
            onOpenMenu={() => setMenuOpen(true)}
            onToggleSidebar={toggleSidebar}
            onOpenSearch={() => setSearchOpen(true)}
            onSignOut={onSignOut}
          />
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1760px] flex-1 px-4 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6"
          >
            {children}
          </main>
        </div>
        <AdminCommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
      </div>
    </TooltipProvider>
  );
}
