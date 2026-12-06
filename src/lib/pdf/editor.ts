import { PDFDocument } from 'pdf-lib';

/** Parse one-based inclusive page ranges, returning zero-based page indices. */
export function parsePageRange(input: string, pageCount: number): number[] {
  const value = input.trim();
  if (!value) throw new Error('Sayfa aralığı girin.');
  const indices: number[] = [];
  const seen = new Set<number>();
  for (const part of value.split(',')) {
    const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
    if (!match) throw new Error('Aralığı 1-3, 5 biçiminde girin.');
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end > pageCount || start > end) {
      throw new Error(`Sayfa numaraları 1 ile ${pageCount} arasında ve artan sırada olmalı.`);
    }
    for (let page = start; page <= end; page++) {
      if (!seen.has(page)) { seen.add(page); indices.push(page - 1); }
    }
  }
  return indices;
}

export function movePage(document: PDFDocument, from: number, to: number): void {
  const count = document.getPageCount();
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= count || to >= count) {
    throw new RangeError('Invalid page index');
  }
  if (from === to) return;
  const page = document.getPage(from);
  document.removePage(from);
  document.insertPage(to, page);
}

export async function copyPages(document: PDFDocument, indices: number[]): Promise<PDFDocument> {
  if (!indices.length || indices.some(index => !Number.isInteger(index) || index < 0 || index >= document.getPageCount())) {
    throw new RangeError('Invalid page selection');
  }
  const result = await PDFDocument.create();
  for (const page of await result.copyPages(document, indices)) result.addPage(page);
  return result;
}

/** Insert copies from a separate document before the zero-based insertion position. */
export async function insertPages(target: PDFDocument, source: PDFDocument, indices: number[], position: number): Promise<void> {
  if (!Number.isInteger(position) || position < 0 || position > target.getPageCount()) {
    throw new RangeError('Invalid insertion position');
  }
  if (!indices.length || indices.some(index => !Number.isInteger(index) || index < 0 || index >= source.getPageCount())) {
    throw new RangeError('Invalid page selection');
  }
  const pages = await target.copyPages(source, indices);
  pages.forEach((page, index) => target.insertPage(position + index, page));
}
