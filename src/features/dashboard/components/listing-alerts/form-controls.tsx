import { Check, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { fieldClass } from "@/features/marketplace/components/posting-form/form-field";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

const fieldLabel = "block text-xs font-semibold uppercase tracking-wide text-t-muted";

/** Same look as the Create a listing form: big rounded fields and option buttons. */
const optionButton = (on: boolean) =>
  cn(
    "ank-btn inline-flex min-h-10 items-center rounded-xl border px-3 text-sm font-medium transition",
    on
      ? "border-t-primary bg-t-primary text-white shadow-sm"
      : "border-t-border bg-t-bg text-t-ink hover:border-t-primary",
  );

/** Adds a custom value on Enter or "Add" without leaving the step. */
export function AddValue({
  label,
  placeholder,
  onAdd,
}: {
  label: string;
  placeholder: string;
  onAdd: (value: string) => void;
}) {
  const { t } = useLanguage();
  const [value, setValue] = useState("");
  const commit = () => {
    const trimmed = value.trim();
    if (trimmed) onAdd(trimmed);
    setValue("");
  };
  return (
    <div className="mt-2 flex gap-2">
      <input
        value={value}
        maxLength={100}
        aria-label={label}
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          }
        }}
        className={cn(fieldClass, "min-w-0 flex-1")}
      />
      <button
        type="button"
        onClick={commit}
        disabled={!value.trim()}
        className="ank-btn inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border border-t-border px-4 text-sm font-semibold disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden /> {t("al.add")}
      </button>
    </div>
  );
}

/** A group of option buttons, labelled like the listing form's fields. */
export function Field({
  label,
  hint,
  onClear,
  children,
}: {
  label: string;
  hint?: string | undefined;
  onClear?: (() => void) | undefined;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <fieldset>
      <div className="flex items-center justify-between gap-2">
        <legend className={fieldLabel}>{label}</legend>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-t-primary hover:underline"
          >
            {t("common.clear")}
          </button>
        ) : null}
      </div>
      <div className="mt-1.5 text-t-ink">{children}</div>
      {hint ? <p className="mt-1.5 text-xs text-t-muted">{hint}</p> : null}
    </fieldset>
  );
}

/** Multi-choice option buttons; long lists show the most listed first and fold the rest. */
export function Options({
  options,
  selected,
  onToggle,
  limit = 12,
}: {
  options: { id: string; label: string; count?: number }[];
  selected: string[];
  onToggle: (id: string) => void;
  limit?: number;
}) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const folded = !expanded && options.length > limit;
  const shown = folded
    ? [
        ...options.slice(0, limit),
        ...options.slice(limit).filter((option) => selected.includes(option.id)),
      ]
    : options;
  return (
    <div className="flex flex-wrap gap-2">
      {shown.map((option) => {
        const on = selected.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(option.id)}
            className={optionButton(on)}
          >
            {on ? <Check className="-ml-0.5 mr-1.5 h-4 w-4" aria-hidden /> : null}
            {option.label}
            {option.count !== undefined && option.count > 0 ? (
              <span
                className={cn(
                  "ml-2 rounded-md px-1.5 text-xs tabular-nums",
                  on ? "bg-white/20 text-white" : "bg-t-surface text-t-muted",
                )}
              >
                {formatNumber(option.count)}
              </span>
            ) : null}
          </button>
        );
      })}
      {options.length > limit ? (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          className="min-h-10 px-2 text-sm font-medium text-t-primary hover:underline"
        >
          {expanded ? t("al.showFewer") : t("al.showAll", { count: formatNumber(options.length) })}
        </button>
      ) : null}
    </div>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      type="number"
      min={0}
      step="any"
      inputMode="decimal"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className={cn(fieldClass, "min-w-0")}
    />
  );
}
