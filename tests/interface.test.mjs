import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAX_PANEL_WIDTH,MIN_PANEL_WIDTH,defaultPreferences,normalizePreferences,resolveTheme} from '../src/lib/preferences.ts';
import {readableFileSize,visibleDocuments} from '../src/lib/library.ts';
import {selectRange,toggleSelection} from '../src/lib/selection.ts';

const documents=[
 {name:'Çalışma.pdf',updated:10,lastOpenedAt:50,blob:{size:300}},
 {name:'ihale 10.pdf',updated:40,blob:{size:900}},
 {name:'İhale 2.pdf',updated:5,lastOpenedAt:20,blob:{size:100}},
];
const names=list=>list.map(document=>document.name);

test('favorites stay above other documents in every sort and preserve ordering within each group',()=>{
 const items=[
  {name:'B.pdf',favorite:true,updated:10,blob:{size:10}},
  {name:'A.pdf',favorite:true,updated:20,blob:{size:20}},
  {name:'0.pdf',updated:30,blob:{size:30}},
  {name:'C.pdf',favorite:false,updated:5,blob:{size:5}},
 ];
 for(const sort of ['opened','name','size']) {
  assert.deepEqual(names(visibleDocuments(items,'',sort)),['A.pdf','B.pdf','0.pdf','C.pdf']);
 }
 assert.deepEqual(names(visibleDocuments(items,'0','opened')),['0.pdf']);
 assert.deepEqual(names(items),['B.pdf','A.pdf','0.pdf','C.pdf']);
 assert.deepEqual(names(visibleDocuments(items.map(item=>({...item,favorite:false})),'','opened')),['0.pdf','A.pdf','B.pdf','C.pdf']);
});

test('stored preferences fall back to defaults when missing, malformed or out of range',()=>{
 assert.deepEqual(normalizePreferences(null),defaultPreferences);
 assert.deepEqual(normalizePreferences('dark'),defaultPreferences);
 assert.deepEqual(normalizePreferences({theme:'neon',libraryView:'table',librarySort:7,railExpanded:'yes',readerPanelWidth:'wide'}),defaultPreferences);
 assert.deepEqual(normalizePreferences({theme:'dark',libraryView:'grid',librarySort:'size',railExpanded:true,readerPanelWidth:300}),{theme:'dark',libraryView:'grid',librarySort:'size',railExpanded:true,readerPanelWidth:300});
});

test('reader panel width is clamped to its resizable range',()=>{
 assert.equal(normalizePreferences({readerPanelWidth:5}).readerPanelWidth,MIN_PANEL_WIDTH);
 assert.equal(normalizePreferences({readerPanelWidth:5000}).readerPanelWidth,MAX_PANEL_WIDTH);
 assert.equal(normalizePreferences({readerPanelWidth:Infinity}).readerPanelWidth,defaultPreferences.readerPanelWidth);
});

test('system theme follows the operating system and explicit themes ignore it',()=>{
 assert.equal(resolveTheme('system',true),'dark');
 assert.equal(resolveTheme('system',false),'light');
 assert.equal(resolveTheme('light',true),'light');
 assert.equal(resolveTheme('dark',false),'dark');
});

test('library orders by last opening, falling back to the date added',()=>{
 assert.deepEqual(names(visibleDocuments(documents,'','opened')),['Çalışma.pdf','ihale 10.pdf','İhale 2.pdf']);
});

test('library name order is Turkish-aware and sorts numbers naturally',()=>{
 assert.deepEqual(names(visibleDocuments(documents,'','name')),['Çalışma.pdf','İhale 2.pdf','ihale 10.pdf']);
});

test('library size order puts the largest file first',()=>{
 assert.deepEqual(names(visibleDocuments(documents,'','size')),['ihale 10.pdf','Çalışma.pdf','İhale 2.pdf']);
});

test('library search matches Turkish dotted and dotless i regardless of case and leaves the source list untouched',()=>{
 const original=[...documents];
 assert.deepEqual(names(visibleDocuments(documents,'İHALE','name')),['İhale 2.pdf','ihale 10.pdf']);
 assert.deepEqual(names(visibleDocuments(documents,'yok','opened')),[]);
 assert.deepEqual(documents,original);
});

test('file sizes switch from KB to MB at one mebibyte',()=>{
 assert.equal(readableFileSize(1536),'1,5 KB');
 assert.equal(readableFileSize(1024*1024),'1 MB');
 assert.equal(readableFileSize(2.5*1024*1024),'2,5 MB');
});

test('clicking a page toggles it in the selection',()=>{
 assert.deepEqual(toggleSelection([1,3],2),[1,3,2]);
 assert.deepEqual(toggleSelection([1,3],3),[1]);
});

test('shift selection adds the whole range in either direction without duplicates',()=>{
 assert.deepEqual(selectRange([2],2,5).sort(),[2,3,4,5]);
 assert.deepEqual(selectRange([0,4],4,2).sort(),[0,2,3,4]);
 assert.deepEqual(selectRange([],3,3),[3]);
});
