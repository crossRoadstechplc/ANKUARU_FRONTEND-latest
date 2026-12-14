import { Check, ChevronDown, Languages } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { LANGUAGE_SWITCH_ENABLED, LANGUAGES, useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/**
 * The interface-language menu (English, Amharic, Afaan Oromoo, Tigrinya). The choice
 * is remembered on this device and applies to the whole site, admin included.
 */
export function LanguageMenu({
  className,
  contentClassName,
  compact = false,
}: {
  className?: string;
  contentClassName?: string;
  /** Icon only, for tight toolbars. */
  compact?: boolean;
}) {
  const { language, setLanguage, t } = useLanguage();
  if (!LANGUAGE_SWITCH_ENABLED) return null;
  const current = LANGUAGES.find((option) => option.id === language) ?? LANGUAGES[0]!;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`${t("header.language")}: ${current.name}`}
        title={t("header.language")}
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-3 text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-t-primary",
          className,
        )}
      >
        <Languages className="h-4 w-4" aria-hidden />
        {!compact && <span lang={current.id}>{current.label}</span>}
        <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className={cn("min-w-[200px] rounded-xl p-1", contentClassName)}
      >
        {LANGUAGES.map((option) => (
          <DropdownMenuItem
            key={option.id}
            lang={option.id}
            onSelect={() => setLanguage(option.id)}
            aria-current={language === option.id ? "true" : undefined}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm",
              language === option.id && "font-semibold",
            )}
          >
            {option.name}
            {language === option.id && <Check className="h-4 w-4" aria-hidden />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
