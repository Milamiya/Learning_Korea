import type { WordInput } from '../services/vocabService';

export type ParsedImportRow = Omit<WordInput, 'deck_id'>;

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((c) => c.trim());
  }

  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function detectDelimiter(lines: string[]): string {
  const sample = lines[0] ?? '';
  if (sample.includes('\t')) return '\t';
  if (sample.includes(';')) return ';';
  if (sample.includes('|')) return '|';
  return ',';
}

function isHeaderRow(cells: string[]): boolean {
  const first = (cells[0] ?? '').toLowerCase();
  const second = (cells[1] ?? '').toLowerCase();
  const headerKeywords = ['hangul', 'korean', 'tiếng hàn', 'từ vựng', 'word'];
  const meaningKeywords = ['meaning', 'meaning_vi', 'nghĩa', 'tiếng việt'];
  return (
    headerKeywords.some((k) => first.includes(k)) &&
    meaningKeywords.some((k) => second.includes(k))
  );
}

/**
 * Chuyển đổi dữ liệu dán từ Excel/Google Sheets hoặc file CSV thành danh sách từ vựng.
 * Thứ tự cột: Hangul | Nghĩa tiếng Việt | Phiên âm | Loại từ | Ví dụ Hàn | Dịch ví dụ | Ghi chú
 */
export function parseVocabularyText(rawText: string): {
  rows: ParsedImportRow[];
  skippedLines: number;
} {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], skippedLines: 0 };
  }

  const delimiter = detectDelimiter(lines);
  const rows: ParsedImportRow[] = [];
  let skippedLines = 0;

  lines.forEach((line, idx) => {
    const cells = splitDelimitedLine(line, delimiter);
    if (idx === 0 && isHeaderRow(cells)) {
      return;
    }

    const hangul = (cells[0] ?? '').trim();
    const meaningVi = (cells[1] ?? '').trim();

    if (!hangul || !meaningVi) {
      skippedLines += 1;
      return;
    }

    rows.push({
      hangul,
      meaning_vi: meaningVi,
      romanization: (cells[2] ?? '').trim(),
      part_of_speech: (cells[3] ?? '').trim() || 'Danh từ',
      example_ko: (cells[4] ?? '').trim(),
      example_vi: (cells[5] ?? '').trim(),
      notes: (cells[6] ?? '').trim(),
      hanja: '',
    });
  });

  return { rows, skippedLines };
}
