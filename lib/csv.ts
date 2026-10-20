/**
 * Small dependency-free CSV parse/stringify.
 * Handles quoted fields, escaped quotes (""), commas inside quotes,
 * embedded newlines inside quotes, and CRLF / LF / CR line endings.
 */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  // Strip BOM if present.
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  while (i < input.length) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      // A quote at the start of a field opens a quoted section. A quote in
      // the middle of an unquoted field is treated literally for leniency.
      if (field.length === 0) {
        inQuotes = true;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === ",") {
      pushField();
      i += 1;
      continue;
    }
    if (ch === "\r") {
      // Handle CRLF as a single line break.
      if (input[i + 1] === "\n") i += 1;
      pushRow();
      i += 1;
      continue;
    }
    if (ch === "\n") {
      pushRow();
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }
  // Flush trailing field/row when the file doesn't end with a newline.
  if (field.length > 0 || row.length > 0 || inQuotes) {
    pushRow();
  }
  // Drop completely empty lines (a row with a single empty field).
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

export function parseCsvWithHeaders(text: string): {
  headers: string[];
  rows: Record<string, string>[];
  rawRows: string[][];
} {
  const all = parseCsv(text);
  if (all.length === 0) return { headers: [], rows: [], rawRows: [] };
  const headers = all[0].map((h) => h.trim());
  const rawRows = all.slice(1);
  const rows = rawRows.map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = (cells[idx] ?? "").trim();
    });
    return obj;
  });
  return { headers, rows, rawRows };
}

function escapeField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function stringifyCsv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => escapeField(cell ?? "")).join(",")).join("\r\n");
}

export function stringifyCsvWithHeaders(
  headers: string[],
  records: Record<string, string>[],
): string {
  const lines: string[][] = [headers];
  for (const record of records) {
    lines.push(headers.map((h) => record[h] ?? ""));
  }
  return stringifyCsv(lines);
}
