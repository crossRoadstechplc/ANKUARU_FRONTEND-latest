import { Fragment, type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

/**
 * Web links (with or without http), email addresses and phone numbers
 * (+251 91 123 4567, 0911 234 567) in plain text.
 */
const PATTERN =
  /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\+?\d[\d\s-]{7,}\d)/g;
/** Punctuation that ends a sentence rather than the link. */
const TRAILING = /[.,;:!?)\]'"»”’]+$/;

function hrefFor(match: string): string | null {
  if (/^https?:\/\//i.test(match)) return match;
  if (/^www\./i.test(match)) return `https://${match}`;
  if (match.includes("@")) return `mailto:${match}`;
  const digits = match.replace(/[^\d+]/g, "");
  // Too short to be a phone number (a year range, a quantity): leave as text.
  return digits.replace(/\D/g, "").length >= 9 ? `tel:${digits}` : null;
}

/** Text with its links, emails and phone numbers made clickable. */
export function Linkify({ text, className }: { text: string; className?: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const found of text.matchAll(PATTERN)) {
    const start = found.index ?? 0;
    let match = found[0];
    const trailing = match.match(TRAILING)?.[0] ?? "";
    if (trailing) match = match.slice(0, -trailing.length);
    const href = hrefFor(match);
    if (!href) continue;
    if (start > last) parts.push(text.slice(last, start));
    const external = href.startsWith("http");
    parts.push(
      <a
        key={start}
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={cn(
          "break-all font-medium text-t-primary underline-offset-2 hover:underline",
          className,
        )}
      >
        {match}
      </a>,
    );
    last = start + match.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </>
  );
}
