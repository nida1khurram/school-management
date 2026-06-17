/**
 * Export data as CSV file download
 */

export interface CsvColumn {
  header: string;
  key: string;
  /** Optional formatter function — receives the raw value, returns display string */
  format?: (value: unknown, row: Record<string, unknown>) => string;
}

/**
 * Generate CSV content from rows + columns definition and trigger browser download.
 *
 * @param rows       Array of data objects
 * @param columns    Column definitions (header label + data key + optional format fn)
 * @param filename   Base filename (without extension)
 */
export function exportCsv(
  rows: Record<string, unknown>[],
  columns: CsvColumn[],
  filename: string
): void {
  if (rows.length === 0) return;

  // Build header row
  const headerRow = columns.map((c) => escapeCsvField(c.header)).join(",");

  // Build data rows
  const dataRows = rows.map((row) =>
    columns
      .map((c) => {
        const value = c.format
          ? c.format(row[c.key], row)
          : row[c.key];
        return escapeCsvField(value);
      })
      .join(",")
  );

  const csv = [headerRow, ...dataRows].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;bom" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}-${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // Escape quotes and wrap in quotes if contains comma, quote, or newline
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
