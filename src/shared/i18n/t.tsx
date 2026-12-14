import type { Vars } from "./core";
import { useLanguage, type MessageKey } from "./use-language";

/** A message as JSX, for markup that is not itself a component with hooks. */
export function T({ k, vars }: { k: MessageKey; vars?: Vars }) {
  const { t } = useLanguage();
  return <>{t(k, vars)}</>;
}
