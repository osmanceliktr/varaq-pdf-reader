import {test} from 'node:test';
import assert from 'node:assert/strict';
import {downloadBlob} from '../src/lib/zip.ts';

test('desktop save waits for completion and forwards exact bytes and filename',async()=>{
 const original=globalThis.window;
 try{
  let complete;let received;
  globalThis.window={desktop:{saveFile:(name,bytes)=>{received={name,bytes};return new Promise(resolve=>{complete=resolve})}}};
  let finished=false;const result=downloadBlob(new Blob([new Uint8Array([0,255,42])]),'belge.pdf').then(value=>{finished=true;return value});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(finished,false);
  assert.equal(received.name,'belge.pdf');assert.deepEqual([...received.bytes],[0,255,42]);
  complete(true);assert.equal(await result,true);
 }finally{globalThis.window=original}
});
test('desktop save cancellation stays distinct from success',async()=>{
 const original=globalThis.window;
 try{globalThis.window={desktop:{saveFile:async()=>false}};assert.equal(await downloadBlob(new Blob(['test']),'test.pdf'),false)}finally{globalThis.window=original}
});
test('desktop save write failure propagates to the caller',async()=>{
 const original=globalThis.window;
 try{globalThis.window={desktop:{saveFile:async()=>{throw new Error('EACCES')}}};await assert.rejects(downloadBlob(new Blob(['test']),'test.pdf'),/EACCES/)}finally{globalThis.window=original}
});
