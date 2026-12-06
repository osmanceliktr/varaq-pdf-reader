'use client';
import {useEffect,useRef,useState} from 'react';
import type {PDFDocumentProxy,RenderTask} from 'pdfjs-dist';
import {zip,downloadBlob} from '../lib/zip';
import {parsePageRange} from '../lib/pdf/editor';
import {exportScale} from '../lib/pdf/tools';

export default function PageImageExport(){
  const [file,setFile]=useState<File|null>(null);
  const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null);
  const [page,setPage]=useState('1');
  const [format,setFormat]=useState<'png'|'jpeg'>('png');
  const [scale,setScale]=useState(2);
  const [loading,setLoading]=useState(false);
  const [rendering,setRendering]=useState(false);
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const renderTask=useRef<RenderTask|null>(null);
  const mounted=useRef(true);
  const pending=useRef(false);const cancelled=useRef(false);const [completed,setCompleted]=useState(0);const [total,setTotal]=useState(0);const [saving,setSaving]=useState(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;renderTask.current?.cancel()}},[]);
  useEffect(()=>{
    let cancelled=false;let task:{destroy:()=>Promise<void>}|undefined;
    setPdf(null);setPage('1');setError('');setStatus('');
    if(!file){setLoading(false);return}
    setLoading(true);
    void(async()=>{try{const data=await file.arrayBuffer();const js=await import('pdfjs-dist/legacy/build/pdf.mjs');if(cancelled)return;js.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';const loadingTask=js.getDocument({data});task=loadingTask;const document=await loadingTask.promise;if(!cancelled)setPdf(document)}catch{if(!cancelled)setError('PDF açılamadı. Şifreli veya bozuk dosyalar desteklenmiyor.')}finally{if(!cancelled)setLoading(false)}})();
    return()=>{cancelled=true;if(task)void task.destroy()};
  },[file]);
  async function exportPage(){
    if(!pdf||!file||pending.current)return;
    let pages:number[];try{pages=parsePageRange(page,pdf.numPages).map(index=>index+1)}catch(error){setError(error instanceof Error?error.message:'Gecersiz aralik.');return}const pageNumber=pages[0];
    if(!Number.isInteger(pageNumber)||pageNumber<1||pageNumber>pdf.numPages){setError(`1 ile ${pdf.numPages} arasında bir sayfa numarası girin.`);return}
    cancelled.current=false;setCompleted(0);setTotal(pages.length);pending.current=true;setRendering(true);setError('');setStatus('');
    let canvas:HTMLCanvasElement|null=null;
    try{
      const entries=[];for(const pageNumber of pages){
      const pdfPage=await pdf.getPage(pageNumber);
      if(!mounted.current||cancelled.current)return;
      const base=pdfPage.getViewport({scale:1});
      const actual=exportScale(base.width,base.height,scale);
      const viewport=pdfPage.getViewport({scale:actual});
      canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.floor(viewport.width));canvas.height=Math.max(1,Math.floor(viewport.height));
      const context=canvas.getContext('2d');if(!context)throw new Error('Görsel oluşturulamadı.');
      context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
      const task=pdfPage.render({canvas,canvasContext:context,viewport});renderTask.current=task;await task.promise;renderTask.current=null;
      if(!mounted.current||cancelled.current)return;
      const mime=format==='jpeg'?'image/jpeg':'image/png';
      const blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,mime,0.9));
      if(!blob||blob.type!==mime)throw new Error('Seçilen görsel biçimi bu tarayıcıda oluşturulamadı.');
      if(!mounted.current||cancelled.current)return;
      if(!mounted.current||cancelled.current)return;const bytes=new Uint8Array(await blob.arrayBuffer());if(!mounted.current||cancelled.current)return;entries.push({name:`sayfa-${pageNumber}.${format==='jpeg'?'jpg':'png'}`,data:bytes});canvas.width=0;canvas.height=0;setCompleted(entries.length);}
      if(cancelled.current||!mounted.current)return;setSaving(true);const saved=await downloadBlob(entries.length===1?new Blob([entries[0].data],{type:format==='jpeg'?'image/jpeg':'image/png'}):zip(entries),entries.length===1?`${file.name.replace(/\.pdf$/i,'')}-${entries[0].name}`:`${file.name.replace(/\.pdf$/i,'')}-gorseller.zip`);
      if(mounted.current)setStatus(saved?'Dosya kaydedildi.':'Kaydetme iptal edildi.');
    }catch(e){if(mounted.current&&!cancelled.current)setError(e instanceof Error?e.message:'Sayfa görseli oluşturulamadı.')}
    finally{if(canvas){canvas.width=0;canvas.height=0}renderTask.current=null;pending.current=false;if(mounted.current){setRendering(false);setSaving(false)}}
  }
  return <>
    <h2>PDF sayfasını görsele dönüştür</h2>
    <p className="hint">Bir PDF sayfasını PNG veya JPG olarak indirin.</p>
    <ol className="steps">
      <li><h3>PDF seç</h3><label className={`btn filePicker${rendering?' disabled':''}`}>PDF seç<input type="file" accept="application/pdf,.pdf" disabled={rendering} onChange={event=>{setFile(event.currentTarget.files?.[0]||null);event.currentTarget.value=''}}/></label>
        {loading&&<p className="hint" role="status">PDF hazırlanıyor…</p>}
        {pdf&&file&&<p className="sourceName">{file.name} · {pdf.numPages} sayfa</p>}</li>
      <li><h3>Sayfa ve biçim</h3><div className="fieldRow"><label className="field">Sayfa<input type="text" placeholder="1-3, 5" value={page} disabled={rendering||!pdf} onChange={event=>setPage(event.target.value)}/></label><label className="field">Biçim<select value={format} disabled={rendering||!pdf} onChange={event=>setFormat(event.target.value as 'png'|'jpeg')}><option value="png">PNG</option><option value="jpeg">JPG</option></select></label><label className="field">Çözünürlük<select value={scale} disabled={rendering||!pdf} onChange={event=>setScale(Number(event.target.value))}><option value={1}>Standart</option><option value={2}>Yüksek</option></select></label></div></li>
      <li><h3>Görseli indir</h3><button type="button" className="btn primary" disabled={rendering||!pdf} title={pdf?undefined:'Önce bir PDF seçin'} onClick={()=>void exportPage()}>{rendering?'Hazırlanıyor…':'Görseli indir'}</button>
        {rendering&&<div className="progressRow"><progress value={completed} max={total}/><span>{completed} / {total}</span><button type="button" className="btn" disabled={saving} onClick={()=>{cancelled.current=true;renderTask.current?.cancel();setStatus('Aktarım iptal edildi.')}}>İptal</button></div>}
        {error&&<p className="fieldError" role="alert">{error}</p>}{status&&<p className="resultText" role="status">{status}</p>}</li>
    </ol>
  </>;
}
