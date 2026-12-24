import type { PriceCurrency } from "@/features/marketplace/stores/preferences-store";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** ETB / USD / EUR / AED; a currency with no recent National Bank rate is turned off. */
export function CurrencySwitch({
  value,
  options,
  onChange,
}: {
  value: PriceCurrency;
  options: { code: PriceCurrency; available: boolean }[];
  onChange: (currency: PriceCurrency) => void;
}) {
  const { t } = useLanguage();
  return (
    <div
      role="radiogroup"
      aria-label={t("cprice.currency")}
      className="inline-flex rounded-lg bg-t-bg p-0.5 ring-1 ring-inset ring-t-border"
    >
      {options.map(({ code, available }) => {
        const active = code === value;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={!available}
            title={available ? undefined : t("cprice.currencyOff", { code })}
            onClick={() => onChange(code)}
            className={cn(
              "h-8 min-w-12 rounded-md px-2.5 text-sm font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              active ? "bg-t-surface text-t-ink shadow-sm" : "text-t-ink/70 hover:text-t-ink",
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
