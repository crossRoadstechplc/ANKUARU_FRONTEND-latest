export type ContentLink = {
  href: string;
  label: string;
  fileName: string | null;
  fileType: string | null;
  host: string;
};

const FILE_TYPES = "pdf|docx?|xlsx?|csv|pptx?|odt|ods|rtf|txt|zip|rar|7z";
/** Where uploaded documents are stored: links there are files to download. */
const FILE_HOSTS = [".digitaloceanspaces.com"];

/** Only web destinations become actions; pasted markup is never rendered as HTML. */
export function contentLink(value: string, label?: string): ContentLink | null {
  try {
    const url = new URL(value.startsWith("www.") ? `https://${value}` : value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    let name = decodeURIComponent(url.pathname.split("/").pop() || "").replace(/^\d{10,}-/, "");
    let extension = new RegExp(`\\.(${FILE_TYPES})$`, "i").exec(name)?.[1];
    const stored = FILE_HOSTS.some((host) => url.hostname.endsWith(host));
    if (!extension && stored) {
      // Uploads sometimes lose the dot ("Notice-CCpdf"): put it back.
      extension = new RegExp(`(${FILE_TYPES})$`, "i").exec(name)?.[1];
      if (extension) name = `${name.slice(0, -extension.length)}.${extension}`;
    }
    // Anything on the file storage is a download, even without a known extension.
    const fileName = extension || (stored && name) ? name : null;
    return {
      href: url.href,
      label: label && !/^(https?:\/\/|www\.)/i.test(label) ? label : fileName || url.hostname,
      fileName,
      fileType: extension?.toUpperCase() || null,
      host: url.hostname,
    };
  } catch {
    return null;
  }
}

export type ContentPart = { text: string } | { link: ContentLink };

/** Recognizes both [label](url) and plain URLs, including bold-wrapped links. */
export function contentParts(value: string): ContentPart[] {
  const text = value.replace(/\*\*(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))\*\*/gi, "$1");
  const pattern =
    /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"*]+|www\.[^\s<>"*]+)/gi;
  const parts: ContentPart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const raw = match[2] || match[3]!;
    const href = match[2] ? raw : raw.replace(/[.,;:!?\])]+$/, "");
    const link = contentLink(href, match[1]);
    if (!link) continue;
    const start = match.index;
    if (start > cursor) parts.push({ text: text.slice(cursor, start) });
    parts.push({ link });
    cursor = start + match[0].length - (match[2] ? 0 : raw.length - href.length);
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}

export function collectContentLinks(...values: (string | null | undefined)[]): ContentLink[] {
  const links = new Map<string, ContentLink>();
  for (const value of values) {
    for (const part of contentParts(value || "")) {
      if ("link" in part && !links.has(part.link.href)) links.set(part.link.href, part.link);
    }
  }
  return [...links.values()];
}

/** Keep instructions while moving standalone links to the shared documents section. */
export function contentText(value: string | null | undefined): string {
  return (value || "")
    .split(/\r?\n/)
    .map((line) => {
      const parts = contentParts(line);
      const links = parts.flatMap((part) => ("link" in part ? [part.link] : []));
      if (!links.length) return line;
      const surrounding = parts
        .flatMap((part) => ("text" in part ? [part.text] : []))
        .join("")
        .replace(/\*\*|__/g, "")
        .trim()
        .replace(/:\s*$/, "");
      if (
        !surrounding ||
        links.some((link) => surrounding === link.fileName || surrounding === link.label)
      )
        return "";
      return parts.map((part) => ("text" in part ? part.text : part.link.label)).join("");
    })
    .join("\n")
    .trim();
}
