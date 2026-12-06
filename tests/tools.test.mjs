import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {blankPdf, imagesToPdf, rewritePdf} from '../src/lib/pdf/tools.ts';

test('blank PDF contains a single A4 page', async () => {
  const document = await PDFDocument.load(await blankPdf());
  assert.equal(document.getPageCount(), 1);
  assert.ok(Math.abs(document.getPage(0).getWidth() - 595.28) < 0.01);
});
test('PNG images create PDF pages in order and empty input is rejected', async () => {
  const png = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+XnN8AAAAASUVORK5CYII=', 'base64'));
  const result = await PDFDocument.load(await imagesToPdf([{bytes:png,type:'png'},{bytes:png,type:'png'}]));
  assert.equal(result.getPageCount(), 2);
  assert.equal(result.getPage(0).getWidth(), 1);
  await assert.rejects(imagesToPdf([]));
});
test('rewritten PDF reopens with its page count and dimensions', async () => {
  const document = await PDFDocument.create();
  document.addPage([230, 340]); document.addPage([450, 670]);
  const rewritten = await PDFDocument.load(await rewritePdf(await document.save({useObjectStreams:false})));
  assert.deepEqual(rewritten.getPages().map(page => page.getSize()), [{width:230,height:340},{width:450,height:670}]);
});
