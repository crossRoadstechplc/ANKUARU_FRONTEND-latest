import { useNavigate } from "@tanstack/react-router";
import { Clock, Search, Zap } from "lucide-react";
import { useEffect, useState } from "react";

import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/shared/components/ui/command";
import { useHydrated } from "@/shared/lib/persisted-store";

import { findNavItem, QUICK_ACTIONS, visibleNav } from "./admin-nav";
import { useLanguage } from "@/shared/i18n/use-language";

/** ⌘K / Ctrl+K: quick actions, recent pages, every page, and user search. */
export function AdminCommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, tx } = useLanguage();
  useHydrated(useAdminUiStore);
  const navigate = useNavigate();
  const { permissions, can } = useAdminAccess();
  const nav = visibleNav(permissions);
  const recent = useAdminUiStore((state) => state.recent);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (to: string, search?: Record<string, string>) => {
    onOpenChange(false);
    void navigate({ to, ...(search ? { search } : {}) });
  };

  const recentPages = recent
    .flatMap((path) => findNavItem(path) ?? [])
    .filter(({ item }) => permissions.includes(item.permission));
  const actions = QUICK_ACTIONS.filter((action) => can(action.permission));
  const typed = query.trim();

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder={t("adm.searchPagesActionsOrUsers")}
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>{t("adm.nothingMatches", { query: typed })}</CommandEmpty>
        {typed && can("users.manage") && (
          <CommandGroup heading={t("ptitle.users")}>
            <CommandItem
              value={`find users ${typed}`}
              onSelect={() => go("/admin/users", { q: typed })}
            >
              <Search className="mr-2 h-4 w-4" aria-hidden />
              {t("adm.findUsers", { query: typed })}
            </CommandItem>
          </CommandGroup>
        )}
        {actions.length > 0 && (
          <CommandGroup heading={t("adm.quickActions")}>
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <CommandItem
                  key={action.label}
                  value={`action ${action.label} ${tx(action.label)}`}
                  onSelect={() => go(action.to)}
                >
                  <Icon className="mr-2 h-4 w-4" aria-hidden />
                  {tx(action.label)}
                  <Zap className="ml-auto h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
        {!typed && recentPages.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading={t("adm.recent")}>
              {recentPages.map(({ group, item }) => (
                <CommandItem
                  key={item.to}
                  value={`recent ${group.label} ${item.label} ${tx(group.label)} ${tx(item.label)}`}
                  onSelect={() => go(item.to)}
                >
                  <Clock className="mr-2 h-4 w-4" aria-hidden />
                  {tx(item.label)}
                  <span className="ml-auto pl-3 text-xs text-muted-foreground">
                    {tx(group.label)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        <CommandSeparator />
        {nav.map((group) => {
          const Icon = group.icon;
          return (
            <CommandGroup key={group.label} heading={tx(group.label)}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.to}
                  value={`${group.label} ${item.label} ${tx(group.label)} ${tx(item.label)}`}
                  onSelect={() => go(item.to)}
                >
                  <Icon className="mr-2 h-4 w-4" aria-hidden />
                  <span>{tx(item.label)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
      </CommandList>
    </CommandDialog>
  );
}
