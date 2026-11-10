import { Lock } from "lucide-react";

import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** Stands in for a price until the visitor signs in. */
export function PriceLock({ className }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", className)}>
      <Lock className="h-4 w-4" aria-hidden />
      {t("card.priceLocked")}
    </span>
  );
}
