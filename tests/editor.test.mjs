import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { parsePageRange, movePage, copyPages, insertPages } from '../src/lib/pdf/editor.ts';

test('page ranges accept individual pages, ranges, whitespace and deduplicate', () => {
  assert.deepEqual(parsePageRange(' 3-4, 1, 3 ', 5), [2, 3, 0]);
});
test('invalid, reversed and out-of-bounds page ranges are rejected', () => {
  for (const value of ['', '0', '2-1', '1-6', '1,,2', '1.5', '1-']) assert.throws(() => parsePageRange(value, 5));
});
test('reordering and extraction survive saving and reopening PDFs', async () => {
  const pdf = await PDFDocument.create();
  for (const width of [100, 200, 300]) pdf.addPage([width, 200]);
  movePage(pdf, 0, 2);
  const saved = await PDFDocument.load(await pdf.save());
  assert.deepEqual(saved.getPages().map(page => page.getWidth()), [200, 300, 100]);
  const split = await copyPages(saved, parsePageRange('2-3', 3));
  const reopened = await PDFDocument.load(await split.save());
  assert.deepEqual(reopened.getPages().map(page => page.getWidth()), [300, 100]);
  assert.equal(saved.getPageCount(), 3);
  assert.throws(() => movePage(saved, -1, 0));
  await assert.rejects(copyPages(saved, []));
});


test('inserts selected pages at the beginning, middle and end without changing the source', async () => {
  const source = await PDFDocument.create();
  for (const width of [101, 102, 103]) source.addPage([width, 200]);
  for (const position of [0, 1, 2]) {
    const target = await PDFDocument.create();
    target.addPage([201, 200]); target.addPage([202, 200]);
    await insertPages(target, source, [2, 0], position);
    const reopened = await PDFDocument.load(await target.save());
    const expected = [201, 202]; expected.splice(position, 0, 103, 101);
    assert.deepEqual(reopened.getPages().map(page => page.getWidth()), expected);
  }
  assert.deepEqual(source.getPages().map(page => page.getWidth()), [101, 102, 103]);
});

test('rejects invalid insertion positions and page selections without modifying target pages', async () => {
  const target = await PDFDocument.create(); target.addPage();
  const source = await PDFDocument.create(); source.addPage();
  for (const [pages, position] of [[[0], -1], [[0], 2], [[], 0], [[1], 0]]) {
    await assert.rejects(insertPages(target, source, pages, position));
    assert.equal(target.getPageCount(), 1);
  }
});
