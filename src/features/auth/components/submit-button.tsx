import { useLanguage } from "@/shared/i18n/use-language";

export function SubmitButton({
  pending,
  label,
  disabled = false,
}: {
  pending: boolean;
  label: string;
  disabled?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="flex h-11 w-full items-center justify-center rounded-lg bg-t-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-t-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary disabled:opacity-60"
    >
      {pending ? t("auth.pleaseWait") : label}
    </button>
  );
}
