import test from 'node:test';
import assert from 'node:assert/strict';
import {exportScale} from '../src/lib/pdf/tools.ts';

test('page export preserves requested scale for ordinary pages',()=>{
  assert.equal(exportScale(600,800,2),2);
});
test('page export caps dimensions and pixel count for large pages',()=>{
  const width=9000,height=12000,scale=exportScale(width,height,2);
  assert.ok(width*scale<=8192 && height*scale<=8192);
  assert.ok(width*height*scale*scale<=16000000.01);
});
test('page export rejects invalid dimensions',()=>{
  for(const [w,h,s] of [[0,10,1],[10,-1,1],[1,1,0],[NaN,1,1]])assert.throws(()=>exportScale(w,h,s));
});
