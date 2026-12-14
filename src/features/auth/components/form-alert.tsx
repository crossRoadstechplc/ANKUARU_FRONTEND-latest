import { useLanguage } from "@/shared/i18n/use-language";

/** A form's error. `message` may be a message key (from a schema) or readable text. */
export function FormAlert({ message }: { message: string }) {
  const { tx } = useLanguage();
  if (!message) return null;
  return (
    <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600" role="alert">
      {tx(message)}
    </p>
  );
}
