// Minimal CSV reader/writer (RFC 4180 style): commas, quotes and new lines inside quotes.

// A value needs quotes if it has a comma, a quote or a new line. Quotes inside are doubled.
function escapeCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

// rows: array of arrays -> CSV text
export function toCsv(rows) {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\n');
}

/**
 * CSV text -> array of rows (each row is an array of strings).
 * Reads character by character, remembering if we are inside quotes.
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'; // "" inside quotes is one real quote
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1; // Windows line end
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  // The last line may not end with a new line.
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  // Skip completely empty lines.
  return rows.filter((r) => r.some((value) => value.trim() !== ''));
}
