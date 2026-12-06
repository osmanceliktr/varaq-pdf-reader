import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {rotatePages} from '../src/lib/pdf/rotation.ts';
test('selected pages rotate relative to their existing orientation and survive saving',async()=>{
 const pdf=await PDFDocument.create();pdf.addPage();pdf.addPage();
 rotatePages(pdf,[0],-90);rotatePages(pdf,[0,1],180);
 const saved=await PDFDocument.load(await pdf.save());
 assert.deepEqual(saved.getPages().map(page=>page.getRotation().angle),[90,180]);
 assert.throws(()=>rotatePages(saved,[2],90));
 assert.throws(()=>rotatePages(saved,[],90));
});
