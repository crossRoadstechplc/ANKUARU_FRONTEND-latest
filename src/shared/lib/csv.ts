type Cell = string | number | boolean | null | undefined;

function escape(value: Cell) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows as CSV text, with a header row taken from `columns`. */
export function toCsv<T>(rows: T[], columns: { header: string; value: (row: T) => Cell }[]) {
  const lines = [columns.map((column) => escape(column.header)).join(",")];
  for (const row of rows) lines.push(columns.map((column) => escape(column.value(row))).join(","));
  return lines.join("\r\n");
}

/** Saves CSV text as a file through the browser's download. */
export function downloadCsv(filename: string, csv: string) {
  // The byte-order mark makes Excel read the file as UTF-8.
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
