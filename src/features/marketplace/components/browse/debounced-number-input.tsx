import { useEffect, useRef, useState, type ComponentProps } from "react";

/** Pause after the last keystroke before the filter applies. */
const DEBOUNCE_MS = 450;

/**
 * A number filter that applies once typing pauses (or on Enter / leaving the
 * box), so "2500" asks the API once instead of four times. The box follows
 * `value` when it changes elsewhere (a removed chip, Clear all).
 */
export function DebouncedNumberInput({
  value,
  onCommit,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: string;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const committed = useRef(value);
  const timer = useRef<number | undefined>(undefined);
  // The latest callback, so a pending commit never applies stale filters.
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const commit = (next: string) => {
    window.clearTimeout(timer.current);
    const trimmed = next.trim();
    if (trimmed === committed.current) return;
    committed.current = trimmed;
    commitRef.current(trimmed);
  };

  return (
    <input
      {...props}
      type="number"
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => commit(next), DEBOUNCE_MS);
      }}
      onBlur={(event) => {
        commit(text);
        props.onBlur?.(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit(text);
        props.onKeyDown?.(event);
      }}
    />
  );
}
