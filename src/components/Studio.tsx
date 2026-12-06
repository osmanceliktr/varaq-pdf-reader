'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {BookOpen,FilePlus2,Files,Home,Settings,Trash2,ChevronLeft,ChevronRight,ChevronDown,ZoomIn,ZoomOut,Download,RotateCw,RotateCcw,Bookmark,Wrench,Maximize,Minimize,MoveHorizontal,Expand,Rows3,Square,Search,Printer,Archive,History,PanelLeft,CircleAlert,X,Check,Upload,FolderOpen} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {rotatePages} from '../lib/pdf/rotation';
import {saveWorkspace,loadWorkspace,deleteWorkspace,type Workspace,clearReadingHistory,list,save,saveProgress,saveBookmarks,toggleFavorite,remove,fingerprint,type Doc} from '../lib/storage';
import type {PDFDocumentProxy} from 'pdfjs-dist';
import MergeQueue from './MergeQueue';
import ReaderPanel,{type ReaderPanelTab} from './ReaderPanel';
import Library from './Library';
import Menu,{type MenuEntry} from './Menu';
import NavRail,{type RailItem} from './NavRail';
import SettingsScreen,{type SettingsCategory} from './SettingsScreen';
import TitleBar,{type MenuDefinition} from './TitleBar';
import Toast,{type ToastMessage} from './Toast';
import {zip,downloadBlob} from '../lib/zip';
import ContinuousReader from './ContinuousReader';
import EditorPageGrid from './EditorPageGrid';
import InsertPages from './InsertPages';
import PdfTools from './PdfTools';
import {copyPages,insertPages,movePage,parsePageRange} from '../lib/pdf/editor';
import {findMatches,rangesForItems} from '../lib/pdf/search';
import {fitZoom,changeZoom} from '../lib/pdf/reader';
import {defaultPreferences,loadPreferences,resolveTheme,savePreferences,type Preferences} from '../lib/preferences';
import {selectRange,toggleSelection} from '../lib/selection';

type Screen='home'|'reader'|'editor'|'tools'|'settings';
const ZOOM_PRESETS=[50,75,100,125,150,200];
const MENU_OFFSET=2;
const railItems:RailItem<Screen>[]=[{id:'home',label:'Ana Sayfa',icon:Home},{id:'reader',label:'PDF Oku',icon:BookOpen},{id:'editor',label:'PDF Düzenle',icon:Files},{id:'tools',label:'PDF araçları',icon:Wrench},{id:'settings',label:'Ayarlar',icon:Settings,bottom:true}];
const isTextEntry=(target:EventTarget|null)=>target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement||(target instanceof HTMLElement&&target.isContentEditable);
export default function Studio(){
 const [layoutVersion,setLayoutVersion]=useState(0);
 const [mergeFiles,setMergeFiles]=useState<File[]>([]);
 const [recovery,setRecovery]=useState<Workspace|null>(null); const [recordStatus,setRecordStatus]=useState('Hazır'); const recoveryWrite=useRef<Promise<void>>(Promise.resolve());
 const [zoomDraft,setZoomDraft]=useState('100');
 const [readerPanelOpen,setReaderPanelOpen]=useState(false);
 const [panelTab,setPanelTab]=useState<ReaderPanelTab>('thumbnails'); const [searchFocus,setSearchFocus]=useState(0); const [librarySearchFocus,setLibrarySearchFocus]=useState(0);
 const [settingsCategory,setSettingsCategory]=useState<SettingsCategory>('appearance');
 const [zoomMenu,setZoomMenu]=useState<{x:number;y:number}|null>(null); const zoomField=useRef<HTMLSpanElement>(null);
 const [dropActive,setDropActive]=useState(false); const [positionSaved,setPositionSaved]=useState<number|null>(null); const [isDesktop,setIsDesktop]=useState(false);
 const selectionAnchor=useRef<number|null>(null);
 const [toast,setToast]=useState<ToastMessage|null>(null); const toastId=useRef(0);
 const showToast=useCallback((message:string,action?:{label:string;run:()=>void})=>setToast({id:++toastId.current,message,actionLabel:action?.label,onAction:action?.run}),[]);
 const dismissToast=useCallback(()=>setToast(null),[]);
 // Interface preferences are read after mount so the static HTML and the first client render agree.
 const [preferences,setPreferences]=useState<Preferences>(defaultPreferences); const [preferencesReady,setPreferencesReady]=useState(false);
 const updatePreferences=useCallback((patch:Partial<Preferences>)=>setPreferences(previous=>({...previous,...patch})),[]);
 useEffect(()=>{setIsDesktop(!!window.desktop);setPreferences(loadPreferences());setPreferencesReady(true)},[]);
 useEffect(()=>{if(preferencesReady)savePreferences(preferences)},[preferences,preferencesReady]);
 useEffect(()=>{if(!preferencesReady)return;const media=window.matchMedia('(prefers-color-scheme: dark)');const apply=()=>{document.documentElement.dataset.theme=resolveTheme(preferences.theme,media.matches)};apply();window.desktop?.setTheme?.(preferences.theme);media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply)},[preferences.theme,preferencesReady]);
 const [rotation,setRotation]=useState(0); const [fullscreen,setFullscreen]=useState(false); const workspace=useRef<HTMLElement>(null); const fitRequest=useRef(0); const [outputName,setOutputName]=useState('duzenlenmis.pdf'); const [pageRange,setPageRange]=useState(''); const [searchText,setSearchText]=useState(''); const [bookmarks,setBookmarks]=useState<number[]>([]); const textLayer=useRef<HTMLDivElement>(null);
 const [screen,setScreen]=useState<Screen>('home'); const [docs,setDocs]=useState<Doc[]>([]); const [doc,setDoc]=useState<Doc|null>(null); const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null); const [page,setPage]=useState(1); const [zoom,setZoom]=useState(1); const [viewMode,setViewMode]=useState<'single'|'continuous'>('single'); const [query,setQuery]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false); const [editFiles,setEditFiles]=useState<File[]>([]); const [selected,setSelected]=useState<number[]>([]); const [editPdf,setEditPdf]=useState<PDFDocument|null>(null); const [revision,setRevision]=useState(0);
 useEffect(()=>setZoomDraft(String(Math.round(zoom*100))),[zoom]);
 const applyZoom=()=>{const value=Number(zoomDraft.trim().replace(',','.').replace(/%/g,''));if(Number.isFinite(value)&&value>0)setZoom(Math.max(0.1,Math.min(3,value/100)));else setZoomDraft(String(Math.round(zoom*100)))};
 useEffect(()=>{void loadWorkspace().then(value=>setRecovery(value||null)).catch(()=>setError('Çalışma kurtarma kaydı okunamadı.'))},[]);
 const persistWorkspace=useCallback(async()=>{if(!editPdf)return;const bytes=await editPdf.save();await saveWorkspace({bytes:new Uint8Array(bytes),name:outputName,updated:Date.now()})},[editPdf,outputName]);
 useEffect(()=>{if(!editPdf)return;setRecordStatus('Çalışma kaydediliyor…');const timer=setTimeout(()=>{recoveryWrite.current=recoveryWrite.current.catch(()=>{}).then(persistWorkspace);void recoveryWrite.current.then(()=>setRecordStatus('Çalışma kurtarma kaydı güncel')).catch(()=>setRecordStatus('Çalışma kaydedilemedi'))},700);return()=>clearTimeout(timer)},[editPdf,revision,outputName,persistWorkspace]);
 const editorGeneration=useRef(0); const canvas=useRef<HTMLCanvasElement>(null); const viewer=useRef<HTMLDivElement>(null); const pendingScroll=useRef<number|null>(null); const pendingPage=useRef<number|null>(null); const scrollOrigin=useRef(false); const progress=useRef<{id:string;page:number;zoom:number;scrollPosition:number;scrollFraction?:number;viewMode:'single'|'continuous'}|null>(null); const progressTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const flushProgress=useCallback(async()=>{if(progressTimer.current)clearTimeout(progressTimer.current);progressTimer.current=null;const current=progress.current;if(current){await saveProgress(current.id,{page:current.page,zoom:current.zoom,scrollPosition:current.scrollPosition,scrollFraction:current.scrollFraction,viewMode:current.viewMode,updated:Date.now()});setPositionSaved(Date.now())}},[]);
 const scheduleProgress=useCallback(()=>{if(progressTimer.current)clearTimeout(progressTimer.current);progressTimer.current=setTimeout(()=>void flushProgress(),500)},[flushProgress]); const input=useRef<HTMLInputElement>(null); const editorInput=useRef<HTMLInputElement>(null);
 useEffect(()=>window.desktop?.onCloseRequested(async()=>{try{await flushProgress();await recoveryWrite.current;await persistWorkspace();window.desktop?.finishClose(true)}catch{setError('Kayıt tamamlanamadı. Uygulama açık bırakıldı.');window.desktop?.finishClose(false)}}),[flushProgress,persistWorkspace]);
 const refresh=useCallback(async()=>{try{setDocs((await list()).sort((a,b)=>(b.lastOpenedAt??b.updated)-(a.lastOpenedAt??a.updated)))}catch{setError('Yerel kitaplık açılamadı. Tarayıcı depolama izinlerini kontrol edin.')}},[]);
 useEffect(()=>{void refresh()},[refresh]);
 const open=async(d:Doc)=>{await flushProgress();try{setBusy(true);setError('');const js=await import('pdfjs-dist/legacy/build/pdf.mjs');js.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';const p=await js.getDocument({data:await d.blob.arrayBuffer()}).promise;pendingScroll.current=d.scrollPosition||0;pendingPage.current=d.viewMode==='continuous'?d.page:null;progress.current={id:d.id,page:d.page,zoom:d.zoom||1,scrollPosition:d.scrollPosition||0,scrollFraction:d.scrollFraction,viewMode:d.viewMode||'single'};setPdf(p);setDoc(d);setRotation(0);setSearchText('');setBookmarks(d.bookmarks||[]);setPage(Math.max(1,Math.min(d.page,p.numPages)));setZoom(d.zoom||1);setViewMode(d.viewMode||'single');setScreen('reader');setPositionSaved(null);if(d.page>1)showToast(`${Math.max(1,Math.min(d.page,p.numPages))}. sayfadan devam edildi`);await saveProgress(d.id,{page:d.page,zoom:d.zoom||1,scrollPosition:d.scrollPosition||0,scrollFraction:d.scrollFraction,viewMode:d.viewMode||'single',lastOpenedAt:Date.now(),updated:Date.now()});await refresh()}catch{setError('PDF açılamadı. Dosya bozuk veya parola korumalı olabilir.')}finally{setBusy(false)}};
 const add=async(files:FileList|File[]|null)=>{if(!files)return; for(const file of Array.from(files)){try{setBusy(true);const bytes=await file.arrayBuffer();const id=await fingerprint(bytes);const existing=(await list()).find(d=>d.id===id);if(existing){await open(existing);continue}const js=await import('pdfjs-dist/legacy/build/pdf.mjs');js.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';const p=await js.getDocument({data:bytes.slice(0)}).promise;const d:Doc={id,name:file.name,blob:file,pages:p.numPages,page:1,zoom:1,updated:Date.now()};await p.loadingTask.destroy();const estimate=await navigator.storage?.estimate?.();if(estimate?.quota!==undefined&&estimate.usage!==undefined&&file.size>estimate.quota-estimate.usage)throw new Error('quota');await save(d);await navigator.storage?.persist?.().catch(()=>false);await refresh();await open(d)}catch{setError('Dosya açılamadı veya cihaz depolaması yetersiz.')}finally{setBusy(false)}}};
 const externalOpen=useRef(add);externalOpen.current=add;const externalQueue=useRef<Promise<void>>(Promise.resolve());
 useEffect(()=>window.desktop?.onExternalPdf(payload=>{externalQueue.current=externalQueue.current.catch(()=>{}).then(async()=>{if(payload.error){setError(payload.error);return}if(payload.bytes&&payload.name)await externalOpen.current([new File([new Uint8Array(payload.bytes)],payload.name,{type:'application/pdf'})])})}),[]);
 useEffect(()=>{if(!pdf||screen!=='reader'||viewMode!=='single'||!canvas.current)return;let cancelled=false;let task:{cancel:()=>void}|undefined;void (async()=>{try{const p=await pdf.getPage(page);if(cancelled||!canvas.current)return;const viewport=p.getViewport({scale:zoom*1.4,rotation:(p.rotate+rotation)%360});const c=canvas.current;c.width=viewport.width;c.height=viewport.height;const context=c.getContext('2d');if(!context)return;const render=p.render({canvas:c,canvasContext:context,viewport});task=render;await render.promise;if(pendingScroll.current!==null&&viewer.current){viewer.current.scrollTop=progress.current?.scrollFraction!==undefined?progress.current.scrollFraction*viewport.height:pendingScroll.current;pendingScroll.current=null}}catch(e){if(!cancelled){console.error(e);setError('PDF sayfası çizilemedi: '+(e instanceof Error?e.message:String(e)))}}})();return()=>{cancelled=true;task?.cancel()}},[pdf,page,zoom,rotation,screen,viewMode]);
 useEffect(()=>{if(!pdf||screen!=='reader'||viewMode!=='single'||!textLayer.current)return;let cancelled=false;let layer:{cancel:()=>void}|undefined;const container=textLayer.current;container.replaceChildren();void(async()=>{try{const [js,p]=await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'),pdf.getPage(page)]);const content=await p.getTextContent();if(cancelled)return;const viewport=p.getViewport({scale:zoom*1.4,rotation:(p.rotate+rotation)%360});container.style.width=`${viewport.width}px`;container.style.height=`${viewport.height}px`;container.style.setProperty('--total-scale-factor',String(viewport.scale));const rendered=new js.TextLayer({textContentSource:content,container,viewport});layer=rendered;await rendered.render();if(cancelled)return;const items=rendered.textContentItemsStr;const matches=rangesForItems(items,findMatches(items.join(''),searchText));rendered.textDivs.forEach((span,index)=>{const ranges=matches[index];if(!ranges?.length)return;const value=items[index];let position=0;const fragment=document.createDocumentFragment();for(const range of ranges){fragment.append(document.createTextNode(value.slice(position,range.start)));const mark=document.createElement('mark');mark.textContent=value.slice(range.start,range.end);fragment.append(mark);position=range.end}fragment.append(document.createTextNode(value.slice(position)));span.replaceChildren(fragment)})}catch(e){if(!cancelled)console.error(e)}})();return()=>{cancelled=true;layer?.cancel();container.replaceChildren()}},[pdf,page,zoom,rotation,screen,searchText,viewMode]);
 const updateBookmarks=async(next:number[])=>{if(!doc)return;try{await saveBookmarks(doc.id,next);setBookmarks(next);setDoc(current=>current&&current.id===doc.id?{...current,bookmarks:next}:current)}catch{setError('Yer imi kaydedilemedi.')}};
 useEffect(()=>{if(!doc||screen!=='reader')return;const current=progress.current;if(!current||current.id!==doc.id)return;
 if(current.viewMode!==viewMode){current.viewMode=viewMode;current.scrollPosition=0;current.scrollFraction=0;pendingScroll.current=0;if(viewMode==='continuous')pendingPage.current=page}
 if(current.page!==page){current.page=page;if(scrollOrigin.current){scrollOrigin.current=false}else{current.scrollPosition=0;current.scrollFraction=0;pendingScroll.current=0;if(viewMode==='continuous')pendingPage.current=page}}
 else if(current.zoom!==zoom){current.scrollPosition=Math.round(current.scrollPosition*zoom/current.zoom);pendingScroll.current=current.scrollPosition;if(viewMode==='continuous')pendingPage.current=page}
 current.zoom=zoom;scrollOrigin.current=false;scheduleProgress()},[doc,page,zoom,viewMode,screen,scheduleProgress]);
 useEffect(()=>{if(screen!=='reader'||viewMode!=='continuous'||pendingPage.current===null||!viewer.current||!pdf)return;let cancelled=false;let timer:ReturnType<typeof setTimeout>|undefined;const requestedPage=pendingPage.current;void pdf.getPage(requestedPage).then(p=>{if(cancelled)return;const viewport=p.getViewport({scale:zoom*1.4,rotation:(p.rotate+rotation)%360});const target=viewer.current?.querySelector<HTMLElement>(`[data-page="${requestedPage}"]`);if(!target)return;target.style.minHeight=`${viewport.height}px`;const surface=target.querySelector<HTMLElement>('.pageSurface');if(surface){surface.style.height=`${viewport.height}px`;surface.style.width=`${viewport.width}px`}timer=setTimeout(()=>{if(cancelled||!viewer.current)return;const root=viewer.current;const offset=progress.current?.scrollFraction!==undefined?progress.current.scrollFraction*viewport.height:(pendingScroll.current||0);root.scrollTop+=target.getBoundingClientRect().top-root.getBoundingClientRect().top+offset-24;pendingPage.current=null;pendingScroll.current=null},50)});return()=>{cancelled=true;if(timer)clearTimeout(timer)}},[pdf,screen,viewMode,page,zoom,rotation,layoutVersion]);
 const onReaderScroll=(element:HTMLDivElement)=>{const current=progress.current;if(!current||pendingPage.current!==null||pendingScroll.current!==null)return;if(viewMode==='single'){current.scrollPosition=element.scrollTop;current.scrollFraction=element.scrollTop/Math.max(1,canvas.current?.height||1);scheduleProgress();return}const pages=element.querySelectorAll<HTMLElement>('.continuousPage');const top=element.getBoundingClientRect().top+36;let visible:HTMLElement|null=null;for(const candidate of pages){if(candidate.getBoundingClientRect().top<=top)visible=candidate;else break}visible??=pages[0]||null;if(!visible)return;const number=Number(visible.dataset.page);current.page=number;current.scrollPosition=Math.max(0,Math.round(top-visible.getBoundingClientRect().top));current.scrollFraction=current.scrollPosition/Math.max(1,visible.getBoundingClientRect().height);scheduleProgress();if(number!==page){scrollOrigin.current=true;setPage(number)}};
 useEffect(()=>{const onPageHide=()=>{void flushProgress()};const onVisibility=()=>{if(document.visibilityState==='hidden')void flushProgress()};window.addEventListener('pagehide',onPageHide);document.addEventListener('visibilitychange',onVisibility);return()=>{void flushProgress();window.removeEventListener('pagehide',onPageHide);document.removeEventListener('visibilitychange',onVisibility)}},[flushProgress]);
 useEffect(()=>()=>{if(pdf)void pdf.loadingTask.destroy()},[pdf]);
 useEffect(()=>{if(screen!=='reader'||!pdf)return;const handler=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();setReaderPanelOpen(true);setPanelTab('search');setSearchFocus(value=>value+1);return}if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement||(e.target instanceof HTMLElement&&e.target.isContentEditable))return;if(e.ctrlKey||e.metaKey){if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(z=>changeZoom(z,0.1))}else if(e.key==='-'||e.key==='_'){e.preventDefault();setZoom(z=>changeZoom(z,-0.1))}return}if(e.key==='ArrowRight')setPage(p=>Math.min(pdf.numPages,p+1));if(e.key==='ArrowLeft')setPage(p=>Math.max(1,p-1));if(e.key==='Home')setPage(1);if(e.key==='End')setPage(pdf.numPages)};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[screen,pdf]);
 useEffect(()=>{if(screen!=='reader'||!pdf||!viewer.current)return;const element=viewer.current;const wheel=(event:WheelEvent)=>{if(!event.ctrlKey)return;event.preventDefault();setZoom(value=>changeZoom(value,event.deltaY<0?0.1:-0.1))};element.addEventListener('wheel',wheel,{passive:false});return()=>element.removeEventListener('wheel',wheel)},[screen,pdf]);
 useEffect(()=>{const update=()=>setFullscreen(document.fullscreenElement===workspace.current);document.addEventListener('fullscreenchange',update);return()=>document.removeEventListener('fullscreenchange',update)},[]);
 useEffect(()=>{fitRequest.current++},[pdf,page,zoom,rotation,screen]);
 const fit=async(mode:'width'|'page')=>{if(!pdf||!viewer.current)return;const request=++fitRequest.current;try{const current=await pdf.getPage(page);if(request!==fitRequest.current||!viewer.current)return;const viewport=current.getViewport({scale:1.4,rotation:(current.rotate+rotation)%360});setZoom(fitZoom(viewport.width,viewport.height,Math.max(1,viewer.current.clientWidth-80),Math.max(1,viewer.current.clientHeight-56),mode))}catch{setError('Sayfa boyutu hesaplanamadı.')}};
 const toggleFullscreen=async()=>{try{if(document.fullscreenElement===workspace.current)await document.exitFullscreen();else if(workspace.current)await workspace.current.requestFullscreen()}catch{setError('Tam ekran açılamadı.')}};
 const loadEditor=async(files:FileList|File[]|null,confirmed=false)=>{if(!files?.length)return;if(files.length>1&&!confirmed){setMergeFiles(Array.from(files));setScreen('editor');return}await persistWorkspace();try{setBusy(true);setError('');const arr=Array.from(files);const merged=await PDFDocument.create();for(const f of arr){const source=await PDFDocument.load(await f.arrayBuffer());const pages=await merged.copyPages(source,source.getPageIndices());pages.forEach(p=>merged.addPage(p))}editorGeneration.current++;setEditFiles(arr);setEditPdf(merged);setSelected([]);selectionAnchor.current=null;setRevision(v=>v+1);setMergeFiles([]);setScreen('editor')}catch{setError('PDF düzenleyiciye yüklenemedi. Şifreli veya bozuk dosyalar desteklenmiyor.')}finally{setBusy(false)}};
 const choosePdf=async(editor=false)=>{if(!window.desktop){(editor?editorInput:input).current?.click();return}try{const picked=await window.desktop.openPdfs(editor);const files=picked.map(item=>new File([new Uint8Array(item.bytes)],item.name,{type:'application/pdf'}));if(editor)await loadEditor(files);else await add(files)}catch{setError('PDF secilemedi.')}};
 const mutate=(fn:(p:PDFDocument)=>void)=>{if(!editPdf)return;try{fn(editPdf);editorGeneration.current++;setRevision(v=>v+1)}catch{setError('İşlem tamamlanamadı.')}};
 const savingFile=useRef(false);
 const download=async(p:PDFDocument,name:string)=>{if(savingFile.current)return;savingFile.current=true;setRecordStatus('Dosya kaydediliyor...');try{const bytes=await p.save();const saved=await downloadBlob(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),name);setRecordStatus(saved?'Dosya kaydedildi.':'Kaydetme iptal edildi.');return saved}catch(error){setRecordStatus('Dosya kaydedilemedi.');throw error}finally{savingFile.current=false}};

 const extract=async()=>{if(!editPdf||!selected.length)return;try{await download(await copyPages(editPdf,[...selected].sort((a,b)=>a-b)),'secili-sayfalar.pdf')}catch{setError('Seçili sayfalar çıkarılamadı.')}};
 const split=async()=>{if(!editPdf||busy)return;setBusy(true);try{const groups=pageRange.split(';').map(group=>parsePageRange(group,editPdf.getPageCount()));if(groups.length===1)await download(await copyPages(editPdf,groups[0]),'sayfa-araligi.pdf');else{const entries=[];for(let index=0;index<groups.length;index++)entries.push({name:`bolum-${index+1}.pdf`,data:await(await copyPages(editPdf,groups[index])).save()});await downloadBlob(zip(entries),'bolunmus.pdf.zip')}setError('')}catch(error){setError(error instanceof Error?error.message:'PDF bölünemedi.')}finally{setBusy(false)}};

 const reorder=(from:number,to:number)=>{if(!editPdf)return;try{movePage(editPdf,from,to);editorGeneration.current++;selectionAnchor.current=null;setSelected(previous=>previous.map(index=>{if(index===from)return to;if(from<to&&index>from&&index<=to)return index-1;if(from>to&&index>=to&&index<from)return index+1;return index}));setRevision(value=>value+1)}catch{setError('Sayfa sırası değiştirilemedi.')}};
 const insertFromPdf=async(source:PDFDocument,indices:number[],position:number)=>{if(!editPdf)return false;const generation=editorGeneration.current;try{const copy=await PDFDocument.load(await editPdf.save());await insertPages(copy,source,indices,position);if(editorGeneration.current!==generation){setError('Belge i\u015flem s\u0131ras\u0131nda de\u011fi\u015fti; l\u00fctfen tekrar deneyin.');return false}editorGeneration.current++;setEditPdf(copy);setSelected(previous=>previous.map(index=>index>=position?index+indices.length:index));setRevision(value=>value+1);setError('');return true}catch{setError('Sayfalar eklenemedi.');return false}};
 const navigate=(id:Screen)=>{if(screen==='reader'&&id!=='reader'){void flushProgress().then(refresh)}if(id==='reader'&&screen!=='reader'&&progress.current){pendingScroll.current=progress.current.scrollPosition;if(viewMode==='continuous')pendingPage.current=page}setScreen(id);setError('')};
 const hasDocument=screen==='reader'&&!!pdf&&!!doc;
 const zoomPercent=Math.round(zoom*100);
 const printDocument=()=>{if(!doc)return;if(window.desktop){void doc.blob.arrayBuffer().then(bytes=>window.desktop!.printPdf(new Uint8Array(bytes))).catch(()=>setError('Yazdirma basarisiz.'));return}const url=URL.createObjectURL(doc.blob);const tab=window.open(url);if(!tab){URL.revokeObjectURL(url);setError('PDF penceresi engellendi.');return}setTimeout(()=>URL.revokeObjectURL(url),60000)};
 const toggleBookmark=()=>void updateBookmarks(bookmarks.includes(page)?bookmarks.filter(n=>n!==page):[...bookmarks,page].sort((a,b)=>a-b));
 const openSearchPanel=()=>{setReaderPanelOpen(true);setPanelTab('search');setSearchFocus(value=>value+1)};
 const togglePanelTab=(tab:ReaderPanelTab)=>{if(readerPanelOpen&&panelTab===tab){setReaderPanelOpen(false);return}setReaderPanelOpen(true);setPanelTab(tab);if(tab==='search')setSearchFocus(value=>value+1)};
 const focusLibrarySearch=()=>{navigate('home');setLibrarySearchFocus(value=>value+1)};
 const openSettings=(category:SettingsCategory)=>{setSettingsCategory(category);navigate('settings')};
 // Deleting is immediate; the toast keeps a copy of the file so "Geri al" can put the record back.
 const removeDocument=async(d:Doc)=>{try{const blob=new Blob([await d.blob.arrayBuffer()],{type:d.blob.type||'application/pdf'});await remove(d.id);await refresh();showToast(`“${d.name}” kitaplıktan kaldırıldı.`,{label:'Geri al',run:()=>void save({...d,blob,cover:undefined}).then(refresh).catch(()=>setError('Belge geri yüklenemedi.'))})}catch{setError('Belge silinemedi.')}};
 const clearHistory=()=>{if(!confirm('Okuma konumlari sifirlansin mi? Belgeler ve yer imleri korunur.'))return;void(async()=>{await flushProgress();await clearReadingHistory();if(progress.current){progress.current.page=1;progress.current.zoom=1;progress.current.scrollPosition=0;progress.current.viewMode='single'}setPage(1);setZoom(1);setViewMode('single');pendingScroll.current=0;await refresh()})().catch(()=>setError('Gecmis temizlenemedi.'))};
 const clearLibrary=()=>{if(confirm('Tüm belgeler ve okuma geçmişi silinsin mi?'))void Promise.all(docs.map(d=>remove(d.id))).then(refresh)};
 const selectPage=(index:number,extendRange:boolean)=>{const anchor=selectionAnchor.current;if(extendRange&&anchor!==null){setSelected(previous=>selectRange(previous,anchor,index));return}setSelected(previous=>toggleSelection(previous,index));selectionAnchor.current=index};
 const deleteSelected=()=>{if(!editPdf||!selected.length)return;if(selected.length>=editPdf.getPageCount()){setError('En az bir sayfa kalmalı.');return}mutate(p=>[...selected].sort((a,b)=>b-a).forEach(i=>p.removePage(i)));setSelected([]);selectionAnchor.current=null};
 const downloadEdited=()=>{if(!editPdf)return;const name=outputName.trim().replace(/[\\/:*?"<>|]/g,'-');if(!name){setError('Dosya adı girin.');return}void download(editPdf,/\.pdf$/i.test(name)?name:name+'.pdf').catch(()=>setError('PDF indirilemedi.'))};
 const downloadPagesArchive=()=>{if(!editPdf)return;void(async()=>{setBusy(true);try{const entries=[];for(let index=0;index<editPdf.getPageCount();index++)entries.push({name:`sayfa-${index+1}.pdf`,data:await (await copyPages(editPdf,[index])).save()});await downloadBlob(zip(entries),'sayfalar.zip')}catch{setError('Sayfalar indirilemedi.')}finally{setBusy(false)}})()};
 const restoreWorkspace=()=>{if(!recovery)return;void PDFDocument.load(recovery.bytes).then(value=>{setEditPdf(value);setOutputName(recovery.name);setRevision(v=>v+1);setRecovery(null);navigate('editor')}).catch(()=>setError('Çalışma açılamadı.'))};
 const openZoomMenu=()=>{if(zoomMenu){setZoomMenu(null);return}const rect=zoomField.current?.getBoundingClientRect();if(rect)setZoomMenu({x:rect.left,y:rect.bottom+MENU_OFFSET})};

 // Application shortcuts. The reader's own handler above covers Ctrl+F, Ctrl+plus/minus and page keys.
 const shortcuts=useRef<(event:KeyboardEvent)=>void>(()=>{});
 shortcuts.current=event=>{
  const command=(event.ctrlKey||event.metaKey)&&!event.altKey&&!event.shiftKey;const key=event.key.toLowerCase();
  const run=(action:()=>void)=>{event.preventDefault();action()};
  if(command&&key==='o')return run(()=>void choosePdf());
  if(command&&key==='k')return run(focusLibrarySearch);
  if(command&&key===',')return run(()=>openSettings(settingsCategory));
  if(hasDocument){
   if(command&&key==='p')return run(printDocument);
   if(command&&key==='b')return run(()=>togglePanelTab('bookmarks'));
   if(command&&key==='d')return run(toggleBookmark);
   if(command&&key==='0')return run(()=>setZoom(1));
   if(event.key==='F11')return run(()=>void toggleFullscreen());
  }
  if(screen==='editor'&&editPdf&&!isTextEntry(event.target)){
   if(event.key==='Delete')return run(deleteSelected);
   if(command&&key==='a')return run(()=>setSelected(Array.from({length:editPdf.getPageCount()},(_,index)=>index)));
  }
 };
 useEffect(()=>{const handler=(event:KeyboardEvent)=>shortcuts.current(event);window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[]);

 // The whole window accepts dropped PDF files: into the editor when it is open, otherwise into the library.
 const dropFiles=useRef<(files:File[])=>void>(()=>{});
 dropFiles.current=files=>{if(screen==='editor')void loadEditor(files);else void add(files)};
 useEffect(()=>{
  let depth=0;
  const carriesFiles=(event:DragEvent)=>Array.from(event.dataTransfer?.types??[]).includes('Files');
  const enter=(event:DragEvent)=>{if(!carriesFiles(event))return;event.preventDefault();depth++;setDropActive(true)};
  const over=(event:DragEvent)=>{if(!carriesFiles(event))return;event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='copy'};
  const leave=(event:DragEvent)=>{if(!carriesFiles(event))return;depth=Math.max(0,depth-1);if(!depth)setDropActive(false)};
  const drop=(event:DragEvent)=>{if(!carriesFiles(event))return;event.preventDefault();depth=0;setDropActive(false);const files=Array.from(event.dataTransfer?.files??[]).filter(file=>file.type==='application/pdf'||/\.pdf$/i.test(file.name));if(files.length)dropFiles.current(files);else setError('Yalnızca PDF dosyaları eklenebilir.')};
  window.addEventListener('dragenter',enter);window.addEventListener('dragover',over);window.addEventListener('dragleave',leave);window.addEventListener('drop',drop);
  return()=>{window.removeEventListener('dragenter',enter);window.removeEventListener('dragover',over);window.removeEventListener('dragleave',leave);window.removeEventListener('drop',drop)};
 },[]);

 const menus:MenuDefinition[]=[
  {label:'Dosya',entries:[
   {label:'PDF aç…',shortcut:'Ctrl+O',onSelect:()=>void choosePdf()},
   {label:'Düzenlemek için PDF aç…',onSelect:()=>{navigate('editor');void choosePdf(true)}},
   {separator:true},
   {label:'Yazdır…',shortcut:'Ctrl+P',disabled:!hasDocument,onSelect:printDocument},
   ...(isDesktop?[{separator:true as const},{label:'Çıkış',shortcut:'Alt+F4',onSelect:()=>window.close()}]:[]),
  ]},
  {label:'Düzen',entries:[
   {label:'Belgede ara',shortcut:'Ctrl+F',disabled:!hasDocument,onSelect:openSearchPanel},
   {label:'Kitaplıkta ara',shortcut:'Ctrl+K',onSelect:focusLibrarySearch},
   {separator:true},
   {label:bookmarks.includes(page)?'Yer imini kaldır':'Yer imi ekle',shortcut:'Ctrl+D',disabled:!hasDocument,onSelect:toggleBookmark},
   {label:'Görünümü döndür',disabled:!hasDocument,onSelect:()=>setRotation(value=>(value+90)%360)},
  ]},
  {label:'Görünüm',entries:[
   {label:'Yakınlaştır',shortcut:'Ctrl++',disabled:!hasDocument,onSelect:()=>setZoom(z=>changeZoom(z,.1))},
   {label:'Uzaklaştır',shortcut:'Ctrl+−',disabled:!hasDocument,onSelect:()=>setZoom(z=>changeZoom(z,-.1))},
   {label:'Gerçek boyut',shortcut:'Ctrl+0',disabled:!hasDocument,onSelect:()=>setZoom(1)},
   {label:'Genişliğe sığdır',disabled:!hasDocument,onSelect:()=>void fit('width')},
   {label:'Sayfaya sığdır',disabled:!hasDocument,onSelect:()=>void fit('page')},
   {separator:true},
   {label:'Sürekli kaydırma',checked:viewMode==='continuous',disabled:!hasDocument,onSelect:()=>setViewMode(mode=>mode==='single'?'continuous':'single')},
   {label:'Yer imleri paneli',shortcut:'Ctrl+B',checked:readerPanelOpen&&panelTab==='bookmarks',disabled:!hasDocument,onSelect:()=>togglePanelTab('bookmarks')},
   {label:'Tam ekran',shortcut:'F11',disabled:!hasDocument,onSelect:()=>void toggleFullscreen()},
   {separator:true},
   {label:'Gezinti çubuğu etiketleri',checked:preferences.railExpanded,onSelect:()=>updatePreferences({railExpanded:!preferences.railExpanded})},
  ]},
  {label:'Araçlar',entries:[
   {label:'PDF Düzenle',onSelect:()=>navigate('editor')},
   {label:'PDF araçları',onSelect:()=>navigate('tools')},
   {separator:true},
   {label:'Ayarlar',shortcut:'Ctrl+,',onSelect:()=>openSettings(settingsCategory)},
  ]},
  {label:'Yardım',entries:[
   {label:'Klavye kısayolları',onSelect:()=>openSettings('shortcuts')},
   {label:'Varaq PDF hakkında',onSelect:()=>openSettings('about')},
  ]},
 ];
 const zoomEntries:MenuEntry[]=[...ZOOM_PRESETS.map(value=>({label:`%${value}`,checked:zoomPercent===value,onSelect:()=>setZoom(value/100)})),{separator:true},{label:'Genişliğe sığdır',onSelect:()=>void fit('width')},{label:'Sayfaya sığdır',onSelect:()=>void fit('page')}];
 const titleDocument=screen==='reader'&&doc&&pdf?doc.name:screen==='editor'&&editPdf?outputName:undefined;
 const editorSummary=editPdf?[editFiles.map(f=>f.name).join(' + '),`${editPdf.getPageCount()} sayfa`].filter(Boolean).join(' · '):'';
 const selectionReason=!editPdf?'Önce bir PDF seçin':selected.length?undefined:'Önce en az bir sayfa seçin';
 const documentReason=editPdf?undefined:'Önce bir PDF seçin';
 const separator=<span className="separator" role="separator" aria-orientation="vertical"/>;

 return <div className="app">
  <TitleBar menus={menus} documentName={titleDocument}/>
  <div className="appBody">
   <NavRail items={railItems} active={screen} expanded={preferences.railExpanded} onNavigate={navigate} onToggle={()=>updatePreferences({railExpanded:!preferences.railExpanded})}/>
   <main className="main">
    {busy&&<div className="busyBar" role="progressbar" aria-label="PDF hazırlanıyor…"/>}
    {error&&<div className="infoBar danger" role="alert"><CircleAlert size={16} aria-hidden="true"/><span className="infoBarMessage">{error}</span><button type="button" className="iconButton" aria-label="Hatayı kapat" onClick={()=>setError('')}><X size={14}/></button></div>}
    {recovery&&<div className="infoBar" role="status"><History size={16} aria-hidden="true"/><span className="infoBarMessage">Kurtarılabilir çalışma: <strong>{recovery.name}</strong></span><button type="button" className="btn primary" onClick={restoreWorkspace}>Devam et</button><button type="button" className="btn subtle danger" onClick={()=>void deleteWorkspace().then(()=>setRecovery(null))}><Trash2 size={14} aria-hidden="true"/>Çalışmayı sil</button></div>}

    {screen==='home'&&<Library docs={docs} query={query} onQueryChange={setQuery} view={preferences.libraryView} onViewChange={libraryView=>updatePreferences({libraryView})} sort={preferences.librarySort} onSortChange={librarySort=>updatePreferences({librarySort})} onOpen={d=>void open(d)} onToggleFavorite={d=>void toggleFavorite(d.id).then(refresh).catch(()=>setError('Favori bilgisi kaydedilemedi.'))} onRemove={d=>void removeDocument(d)} onAdd={()=>void choosePdf()} onEdit={()=>void choosePdf(true)} onTools={()=>navigate('tools')} searchFocus={librarySearchFocus}/>}

    {screen==='reader'&&<section className="screen reader" ref={workspace}>{pdf&&doc?<>
     <div className="toolbar" role="toolbar" aria-label="Okuyucu araç çubuğu">
      <button type="button" className="iconButton" aria-label="Yan panel" title="Yan panel" aria-pressed={readerPanelOpen} aria-controls="reader-panel" onClick={()=>setReaderPanelOpen(open=>!open)}><PanelLeft/></button>
      {separator}
      <button type="button" className="iconButton" aria-label="PDF yazdır" title="PDF yazdır (Ctrl+P)" onClick={printDocument}><Printer/></button>
      <button type="button" className="iconButton" aria-label="Belgede ara" title="Belgede ara (Ctrl+F)" aria-expanded={readerPanelOpen&&panelTab==='search'} aria-controls="reader-panel" onClick={()=>togglePanelTab('search')}><Search/></button>
      <span className="spacer"/>
      <button type="button" className="iconButton" aria-label="Önceki sayfa" title="Önceki sayfa (←)" disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}><ChevronLeft/></button>
      <input className="pageInput" aria-label="Sayfa numarası" type="number" min="1" max={pdf.numPages} value={page} onChange={e=>setPage(Math.max(1,Math.min(pdf.numPages,Number(e.target.value)||1)))}/>
      <span className="toolbarText">/ {pdf.numPages}</span>
      <button type="button" className="iconButton" aria-label="Sonraki sayfa" title="Sonraki sayfa (→)" disabled={page>=pdf.numPages} onClick={()=>setPage(p=>Math.min(pdf.numPages,p+1))}><ChevronRight/></button>
      {separator}
      <button type="button" className="iconButton" aria-label="Uzaklaştır" title="Uzaklaştır (Ctrl+−)" onClick={()=>setZoom(z=>changeZoom(z,-.1))}><ZoomOut/></button>
      <span className="zoomField" ref={zoomField}><input aria-label="Yakınlaştırma yüzdesi" title="%10 ile %300 arasında" inputMode="decimal" value={zoomDraft} onChange={event=>setZoomDraft(event.target.value)} onBlur={applyZoom} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur()}if(event.key==='Escape'){setZoomDraft(String(Math.round(zoom*100)));event.currentTarget.blur()}}}/><span aria-hidden="true">%</span><button type="button" className="zoomMenuButton" aria-label="Yakınlaştırma seçenekleri" title="Yakınlaştırma seçenekleri" aria-haspopup="menu" aria-expanded={!!zoomMenu} onClick={openZoomMenu}><ChevronDown size={14}/></button></span>
      <button type="button" className="iconButton" aria-label="Yakınlaştır" title="Yakınlaştır (Ctrl++)" onClick={()=>setZoom(z=>changeZoom(z,.1))}><ZoomIn/></button>
      {separator}
      <button type="button" className="iconButton" aria-label="Genişliğe sığdır" title="Genişliğe sığdır" onClick={()=>void fit('width')}><MoveHorizontal/></button>
      <button type="button" className="iconButton" aria-label="Sayfaya sığdır" title="Sayfaya sığdır" onClick={()=>void fit('page')}><Expand/></button>
      <span className="spacer"/>
      <button type="button" className="iconButton" aria-label="Görünümü döndür" title="Görünümü döndür" onClick={()=>setRotation(value=>(value+90)%360)}><RotateCw/></button>
      {separator}
      <button type="button" className="iconButton" aria-label={viewMode==='single'?'Sürekli kaydırmaya geç':'Tek sayfaya geç'} title={viewMode==='single'?'Sürekli kaydırma':'Tek sayfa'} aria-pressed={viewMode==='continuous'} onClick={()=>setViewMode(mode=>mode==='single'?'continuous':'single')}>{viewMode==='single'?<Rows3/>:<Square/>}</button>
      <button type="button" className="iconButton" aria-label={fullscreen?'Tam ekrandan çık':'Tam ekran'} title={fullscreen?'Tam ekrandan çık':'Tam ekran (F11)'} onClick={()=>void toggleFullscreen()}>{fullscreen?<Minimize/>:<Maximize/>}</button>
      {separator}
      <button type="button" className="iconButton" aria-label={bookmarks.includes(page)?'Yer imini kaldır':'Yer imi ekle'} title={bookmarks.includes(page)?'Yer imini kaldır (Ctrl+D)':'Yer imi ekle (Ctrl+D)'} aria-pressed={bookmarks.includes(page)} onClick={toggleBookmark}><Bookmark fill={bookmarks.includes(page)?'currentColor':'none'}/></button>
     </div>
     <div className="readerBody">
      {readerPanelOpen&&<ReaderPanel pdf={pdf} currentPage={page} query={searchText} onQueryChange={setSearchText} onPageChange={setPage} bookmarks={bookmarks} onRemoveBookmark={n=>void updateBookmarks(bookmarks.filter(b=>b!==n))} tab={panelTab} onTabChange={setPanelTab} width={preferences.readerPanelWidth} onWidthChange={readerPanelWidth=>updatePreferences({readerPanelWidth})} searchFocus={searchFocus}/>}
      <div className="viewer" ref={viewer} onScroll={e=>onReaderScroll(e.currentTarget)}><div className="pageSurface" style={{display:viewMode==='single'?undefined:'none'}}><canvas ref={canvas}/><div ref={textLayer} className="textLayer"/></div>{viewMode==='continuous'&&<ContinuousReader onReady={()=>setLayoutVersion(value=>value+1)} pdf={pdf} zoom={zoom} rotation={rotation} searchText={searchText} viewer={viewer}/>}</div>
     </div>
     {zoomMenu&&<Menu entries={zoomEntries} label="Yakınlaştırma seçenekleri" x={zoomMenu.x} y={zoomMenu.y} owner={zoomField} onClose={restoreFocus=>{setZoomMenu(null);if(restoreFocus)zoomField.current?.querySelector('button')?.focus()}}/>}
    </>:<div className="emptyState"><BookOpen size={32} aria-hidden="true"/><h2>Okumaya başlayın</h2><p>Kitaplığınızdan bir belge açın veya yeni bir PDF seçin.</p><button type="button" className="btn primary large" onClick={()=>void choosePdf()}>PDF seç</button></div>}</section>}

    {screen==='editor'&&<section className="screen">
     <div className="commandBar" role="toolbar" aria-label="Düzenleyici komutları">
      <button type="button" className="btn" title="Düzenlenecek PDF dosyalarını seç" onClick={()=>void choosePdf(true)}><FolderOpen size={16}/>PDF seç</button>
      {separator}
      <button type="button" className="btn subtle" disabled={!editPdf||!selected.length} title={selectionReason} onClick={()=>mutate(p=>rotatePages(p,selected,-90))}><RotateCcw size={16}/>Sola 90°</button>
      <button type="button" className="btn subtle" disabled={!editPdf||!selected.length} title={selectionReason} onClick={()=>mutate(p=>rotatePages(p,selected,90))}><RotateCw size={16}/>Sağa 90°</button>
      <button type="button" className="btn subtle" disabled={!editPdf||!selected.length} title={selectionReason} onClick={()=>mutate(p=>rotatePages(p,selected,180))}>180°</button>
      {separator}
      <button type="button" className="btn subtle" disabled={!editPdf||!selected.length} title={selectionReason??'Seçili sayfaları sil (Delete)'} onClick={deleteSelected}><Trash2 size={16}/>Sil</button>
      <button type="button" className="btn subtle" disabled={!editPdf} title={documentReason} onClick={()=>mutate(p=>p.addPage())}><FilePlus2 size={16}/>Boş sayfa ekle</button>
      <button type="button" className="btn subtle" disabled={!editPdf||!selected.length} title={selectionReason} onClick={()=>void extract()}>Seçileni çıkar</button>
      <span className="spacer"/>
      <label className="inlineField">Dosya adı<input value={outputName} disabled={!editPdf} onChange={event=>setOutputName(event.target.value)}/></label>
      <button type="button" className="btn primary" disabled={!editPdf} title={documentReason} onClick={downloadEdited}><Download size={16}/>İndir</button>
     </div>
     <div className="editorBody">
      <div className="screenBody">
       {mergeFiles.length>0&&<MergeQueue files={mergeFiles} onChange={setMergeFiles} busy={busy} onMerge={()=>void loadEditor(mergeFiles,true)} onCancel={()=>setMergeFiles([])}/>}
       {editPdf?<>
        <div className="paneHeader"><h1>PDF düzenle</h1><span>{editorSummary}</span></div>
        <p className="hint">Sayfaları seçin, döndürün veya yeni bir belge oluşturun. Sayfaları tutamaçla sürükleyerek veya klavyeyle taşıyabilirsiniz.</p>
        <EditorPageGrid document={editPdf} revision={revision} selected={selected} onSelect={selectPage} onMove={reorder}/>
        <p className="hint">Birden fazla PDF seçerseniz dosyalar seçildikleri sırayla birleştirilir. Düzenleme dijital imzaları geçersiz kılabilir.</p>
       </>:mergeFiles.length===0&&<div className="emptyState"><Files size={32} aria-hidden="true"/><h2>Bir PDF seçin</h2><p>Birden fazla dosya seçerek birleştirebilirsiniz.</p><button type="button" className="btn primary large" onClick={()=>void choosePdf(true)}>Dosya seç</button></div>}
      </div>
      {editPdf&&<aside className="sidePane" aria-label="Sayfa işlemleri">
       <InsertPages pageCount={editPdf.getPageCount()} onInsert={insertFromPdf}/>
       <section className="sideSection"><h2><label htmlFor="page-range">Sayfa aralığını ayrı PDF olarak indir</label></h2><div className="fieldRow"><input id="page-range" placeholder="Örn. 1-3, 5" value={pageRange} onChange={event=>setPageRange(event.target.value)}/><button type="button" className="btn" onClick={()=>void split()}>Aralığı çıkar</button></div><p className="hint">Birden fazla parça için aralıkları noktalı virgülle ayırın: 1-3; 4-6</p></section>
       <section className="sideSection"><h2>Sayfaları ayır</h2><button type="button" className="btn" disabled={busy} onClick={downloadPagesArchive}><Archive size={16} aria-hidden="true"/>Her sayfayı ZIP olarak indir</button></section>
      </aside>}
     </div>
    </section>}

    {screen==='tools'&&<PdfTools onOpenEditor={()=>navigate('editor')}/>}
    {screen==='settings'&&<SettingsScreen category={settingsCategory} onCategoryChange={setSettingsCategory} preferences={preferences} onPreferencesChange={updatePreferences} documentCount={docs.length} onClearHistory={clearHistory} onClearLibrary={clearLibrary}/>}
   </main>
  </div>
  <footer className="statusBar">
   <span className="statusLeft" role="status">{busy&&<span className="statusSpinner" aria-hidden="true"/>}{busy?'İşleniyor…':recordStatus}</span>
   <span className="statusCenter">{screen==='reader'&&doc&&pdf?doc.name:screen==='editor'&&editPdf?editorSummary:''}</span>
   <span className="statusRight">
    {hasDocument&&positionSaved&&<span title="Okuma konumu otomatik kaydedilir"><Check size={12} aria-hidden="true"/>Konum kaydedildi {new Date(positionSaved).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})}</span>}
    {hasDocument&&pdf&&<span>Sayfa {page} / {pdf.numPages} · %{zoomPercent}</span>}
    {screen==='editor'&&editPdf&&<span>{editPdf.getPageCount()} sayfa · {selected.length} seçili</span>}
    <span>Yerel çalışma alanı</span>
   </span>
  </footer>
  <Toast toast={toast} onDismiss={dismissToast}/>
  {dropActive&&<div className="dropOverlay" aria-hidden="true"><div className="dropCard"><Upload size={28}/><strong>{screen==='editor'?'Düzenlemek için PDF dosyalarını bırakın':'Kitaplığa eklemek için PDF dosyalarını bırakın'}</strong></div></div>}
  <input ref={input} type="file" accept="application/pdf" hidden onChange={e=>{void add(e.target.files);e.target.value=''}}/>
  <input ref={editorInput} type="file" accept="application/pdf" multiple hidden onChange={e=>{void loadEditor(e.target.files);e.target.value=''}}/>
 </div>
}
