import test from 'node:test';
import assert from 'node:assert/strict';
import {fitZoom,changeZoom} from '../src/lib/pdf/reader.ts';
test('width and page fit respect the available viewport',()=>{
  assert.equal(fitZoom(600,800,300,300,'width'),0.5);
  assert.equal(fitZoom(600,800,300,300,'page'),0.375);
});
test('fit and manual zoom clamp extreme values',()=>{
  assert.equal(fitZoom(1000,1000,10,10,'page'),0.1);
  assert.equal(fitZoom(10,10,1000,1000,'width'),3);
  assert.equal(changeZoom(0.1,-0.1),0.1);
  assert.equal(changeZoom(3,0.1),3);
  assert.throws(()=>fitZoom(0,10,10,10,'width'));
});
