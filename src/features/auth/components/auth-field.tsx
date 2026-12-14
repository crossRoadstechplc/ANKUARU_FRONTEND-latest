import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { forwardRef, useId, useState, type InputHTMLAttributes } from "react";

import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

const inputClass =
  "h-11 w-full rounded-lg border border-t-border bg-t-surface pl-10 pr-4 text-sm text-t-ink outline-none transition focus:border-t-primary focus:ring-4 focus:ring-t-primary/10 aria-[invalid=true]:border-red-500";

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: LucideIcon;
  error?: string | undefined;
};

/** A labelled input with a leading icon and its validation message. */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { label, icon: Icon, error, type, className, ...input },
  ref,
) {
  const errorId = useId();
  const { t, tx } = useLanguage();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label className="block text-sm font-medium">
        {label}
        <span className="relative mt-1.5 block">
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            ref={ref}
            type={isPassword && revealed ? "text" : type}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className={cn(inputClass, isPassword && "pr-12", className)}
            {...input}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setRevealed((visible) => !visible)}
              className="ank-btn absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-t-muted hover:bg-t-bg hover:text-t-ink"
              aria-label={revealed ? t("auth.hidePassword") : t("auth.showPassword")}
            >
              {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </span>
      </label>
      {/* Outside the label, so the message is a description, not part of the name. */}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-semibold text-red-600">
          {tx(error)}
        </p>
      )}
    </div>
  );
});
