/**
 * Parser/serializer CSV vanilla — RFC 4180-ish.
 * Sem dep externa.
 */

/** Autodetecta separador: ';' se ha mais ';' que ',' na primeira linha; senao ','. */
export function detectSeparator(text: string): ',' | ';' {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semis = (firstLine.match(/;/g) ?? []).length;
  return semis > commas ? ';' : ',';
}

/**
 * Parse CSV para matriz `[linha][col]`. Suporta aspas duplas com escape `""`,
 * separador autodetectado. Linhas totalmente vazias sao puladas.
 */
export function parseCSV(text: string, sepArg?: ',' | ';'): string[][] {
  const sep = sepArg ?? detectSeparator(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  const flushRow = () => {
    if (row.length > 0 && !(row.length === 1 && row[0] === '')) {
      rows.push(row);
    }
    row = [];
  };

  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      i++;
      continue;
    }

    if (ch === sep) {
      row.push(field);
      field = '';
      i++;
      continue;
    }

    if (ch === '\r') {
      i++;
      continue;
    }

    if (ch === '\n') {
      row.push(field);
      field = '';
      flushRow();
      i++;
      continue;
    }

    field += ch;
    i++;
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    flushRow();
  }

  return rows;
}

/**
 * Serializa matriz para CSV. Campo eh quoted se contiver separador, aspas,
 * ou quebra de linha. Aspas internas viram `""`.
 */
export function stringifyCSV(
  rows: string[][],
  sep: ',' | ';' = ',',
): string {
  return rows
    .map((row) =>
      row
        .map((field) => {
          if (
            field.includes(sep) ||
            field.includes('"') ||
            field.includes('\n') ||
            field.includes('\r')
          ) {
            return `"${field.replace(/"/g, '""')}"`;
          }
          return field;
        })
        .join(sep),
    )
    .join('\n');
}
