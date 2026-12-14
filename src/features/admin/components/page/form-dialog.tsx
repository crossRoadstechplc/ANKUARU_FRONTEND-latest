import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { btnPrimary } from "@/features/admin/components/page/buttons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * The admin console's add/edit form, in a dialog over the page's table. Pages
 * keep the table in view and open this from a "New …" button or a row's edit action.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        {...(description ? {} : { "aria-describedby": undefined })}
        className="theme-digital admin-console max-h-[90dvh] max-w-xl overflow-y-auto rounded-2xl border-t-border bg-t-surface text-t-ink"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && (
            <DialogDescription className="text-t-muted">{description}</DialogDescription>
          )}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** The header button that opens a page's FormDialog. */
export function NewButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(btnPrimary, "h-9 px-4")}>
      <Plus className="h-4 w-4" aria-hidden /> {label}
    </button>
  );
}

/** Cancel and submit, at the foot of a FormDialog's form. */
export function FormDialogActions({
  submitLabel,
  onCancel,
  className,
}: {
  submitLabel: string;
  onCancel: () => void;
  className?: string;
}) {
  const { t } = useLanguage();
  return (
    <div className={cn("flex justify-end gap-2 pt-1", className)}>
      <button
        type="button"
        onClick={onCancel}
        className="h-10 rounded-lg px-4 text-sm font-medium text-t-muted hover:bg-t-bg hover:text-t-ink"
      >
        {t("common.cancel")}
      </button>
      <button type="submit" className={cn(btnPrimary, "h-10 px-5 text-sm")}>
        {submitLabel}
      </button>
    </div>
  );
}
