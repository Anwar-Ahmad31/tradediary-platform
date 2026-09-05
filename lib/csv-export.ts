/**
 * CSV writer for trade export (Module 11). No library dependency, same
 * reasoning as `lib/csv-parser.ts`'s import-side choice in Module 10:
 * broker/spreadsheet-friendly CSV is simple enough not to need one, and
 * this keeps both directions (import/export) symmetric.
 *
 * RFC 4180-ish escaping: a field is wrapped in quotes if it contains a
 * comma, a quote, or a newline, and any quote inside it is doubled.
 */
export function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [headers.map(escapeCsvField).join(",")];
  for (const row of rows) {
    lines.push(row.map((cell) => escapeCsvField(cell == null ? "" : String(cell))).join(","));
  }
  // CRLF line endings — the conventional CSV default, and what makes Excel
  // on Windows (this project's primary dev target, per PROGRESS.md) open
  // the file without any "looks fine but every row is one long line"
  // surprises some LF-only CSVs trigger there.
  return lines.join("\r\n");
}
