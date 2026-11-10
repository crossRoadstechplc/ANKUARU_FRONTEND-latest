/** The outlined secondary button used beside "New …" in page headers. */
export const outlineButtonClass =
  "inline-flex h-9 items-center gap-2 rounded-lg border border-t-primary bg-t-surface px-4 text-sm font-semibold text-t-primary hover:bg-t-soft";

/** A small button in the bulk-selection bar. */
export const bulkButtonClass =
  "h-8 rounded-md border border-t-primary/30 bg-t-surface px-3 text-xs font-semibold hover:bg-t-bg";

/** Downloads rows as a CSV file. */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const cell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: `${filename}-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  link.click();
  URL.revokeObjectURL(url);
}

/** A compact outlined button for a row's main action, e.g. Approve. */
export const rowActionClass =
  "inline-flex h-8 items-center whitespace-nowrap rounded-lg border border-t-primary px-3 text-xs font-semibold text-t-primary transition-colors hover:bg-t-soft";

/** A compact quiet button for a row's secondary action, e.g. Close. */
export const rowQuietClass =
  "inline-flex h-8 items-center whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-t-muted transition-colors hover:bg-t-bg hover:text-t-ink";
