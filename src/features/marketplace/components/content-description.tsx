import { Download, ExternalLink, FileText } from "lucide-react";

import { contentParts, type ContentLink } from "@/features/marketplace/lib/content-links";
import { Linkify } from "@/shared/components/ui/linkify";
import { useLanguage } from "@/shared/i18n/use-language";

/** The button text for a web link ("Apply now", "Register now"…), already translated. */
type WebActionLabel = string;

export function ContentLinkCard({
  link,
  webActionLabel,
}: {
  link: ContentLink;
  webActionLabel?: WebActionLabel;
}) {
  const { t } = useLanguage();
  const Icon = link.fileName ? FileText : ExternalLink;
  return (
    <a
      href={link.href}
      download={link.fileName || undefined}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-t-border bg-t-surface p-3.5 transition-colors hover:border-t-primary/40 hover:bg-t-soft/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-t-soft text-t-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 basis-28">
        <span className="block break-words text-sm font-semibold leading-5 text-t-ink">
          {link.label}
        </span>
        <span className="mt-0.5 block break-all text-xs leading-5 text-t-muted">
          {link.fileType
            ? t("cd.docType", { type: link.fileType })
            : link.fileName
              ? t("cd.document")
              : link.host}
        </span>
      </span>
      <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-t-primary/10 px-3 py-2 text-xs font-semibold text-t-primary group-hover:bg-t-primary group-hover:text-white">
        {link.fileName ? (
          <Download className="size-3.5" aria-hidden />
        ) : (
          <ExternalLink className="size-3.5" aria-hidden />
        )}
        {link.fileName ? t("common.download") : (webActionLabel ?? t("cd.applyNow"))}
      </span>
    </a>
  );
}

function Emphasis({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g).map((part, index) =>
    /^(\*\*|__)/.test(part) ? (
      <strong key={index} className="font-semibold text-t-ink">
        <Linkify text={part.slice(2, -2)} />
      </strong>
    ) : (
      <Linkify key={index} text={part} />
    ),
  );
}

function InlineContent({ text, webActionLabel }: { text: string; webActionLabel: WebActionLabel }) {
  const { t } = useLanguage();
  return contentParts(text).map((part, index) =>
    "text" in part ? (
      <Emphasis key={index} text={part.text} />
    ) : (
      <a
        key={index}
        href={part.link.href}
        download={part.link.fileName || undefined}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex max-w-full items-baseline gap-1 break-words font-semibold text-t-primary underline decoration-t-primary/30 underline-offset-4 hover:decoration-current"
      >
        {part.link.fileName ? t("cd.downloadNamed", { name: part.link.label }) : webActionLabel}
        <span className="sr-only">
          {part.link.fileName ? "" : t("cd.atHost", { host: part.link.host })}{" "}
          {t("cd.opensNewTab")}
        </span>
      </a>
    ),
  );
}

/** Readable content: paragraphs, simple headings/lists, and document cards. */
export function ContentDescription({
  text,
  webActionLabel: webActionLabelProp,
}: {
  text: string;
  webActionLabel?: WebActionLabel;
}) {
  const { t } = useLanguage();
  const webActionLabel = webActionLabelProp ?? t("cd.applyNow");
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!.trim();
    if (!line) continue;
    const parts = contentParts(line);
    const links = parts.flatMap((part) => ("link" in part ? [part.link] : []));
    const surrounding = parts
      .flatMap((part) => ("text" in part ? [part.text] : []))
      .join("")
      .replace(/\*\*|__/g, "")
      .trim()
      .replace(/:\s*$/, "");
    const single = links.length === 1 ? links[0] : undefined;
    if (
      single &&
      (!surrounding || surrounding === single.fileName || surrounding === single.label)
    ) {
      blocks.push(<ContentLinkCard key={index} link={single} webActionLabel={webActionLabel} />);
    } else if (/^#{1,6}\s+/.test(line)) {
      blocks.push(
        <h3 key={index} className="pt-2 text-base font-semibold text-t-ink">
          <InlineContent text={line.replace(/^#{1,6}\s+/, "")} webActionLabel={webActionLabel} />
        </h3>,
      );
    } else if (/^(?:[-*•]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\d/.test(line);
      const pattern = ordered ? /^\d+[.)]\s+/ : /^[-*•]\s+/;
      const start = index;
      const items = [];
      while (index < lines.length && pattern.test(lines[index]!.trim())) {
        items.push(
          <li key={index} className="pl-1">
            <InlineContent
              text={lines[index]!.trim().replace(pattern, "")}
              webActionLabel={webActionLabel}
            />
          </li>,
        );
        index++;
      }
      index--;
      blocks.push(
        ordered ? (
          <ol
            key={start}
            start={Number.parseInt(line, 10)}
            className="list-decimal space-y-2 pl-5 marker:font-medium marker:text-t-muted"
          >
            {items}
          </ol>
        ) : (
          <ul key={start} className="list-disc space-y-2 pl-5 marker:text-t-primary">
            {items}
          </ul>
        ),
      );
    } else {
      blocks.push(
        <p key={index} className="break-words">
          <InlineContent text={line} webActionLabel={webActionLabel} />
        </p>,
      );
    }
  }
  return <div className="space-y-4 text-[15px] leading-7 text-t-ink/85 sm:text-base">{blocks}</div>;
}
