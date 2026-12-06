'use client';
import {useRef, useState} from 'react';
import {PDFDocument} from 'pdf-lib';
import {parsePageRange} from '../lib/pdf/editor';

type Props = {pageCount: number; onInsert: (source: PDFDocument, indices: number[], position: number) => Promise<boolean>};
export default function InsertPages({pageCount,onInsert}:Props) {
  const [source,setSource]=useState<PDFDocument|null>(null);
  const [fileName,setFileName]=useState('');
  const [range,setRange]=useState('');
  const [position,setPosition]=useState(String(pageCount+1));
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const request=useRef(0);
  const insertPending=useRef(false);
  async function chooseFile(file:File|null) {
    const current=++request.current;
    setSource(null);setFileName('');setError('');
    if(!file)return;
    setLoading(true);
    try {
      const pdf=await PDFDocument.load(await file.arrayBuffer());
      if(current!==request.current)return;
      setSource(pdf);setFileName(file.name);setRange(`1-${pdf.getPageCount()}`);
    } catch {
      if(current===request.current)setError('PDF açılamadı. Şifreli veya bozuk dosyalar desteklenmiyor.');
    } finally {if(current===request.current)setLoading(false)}
  }
  async function submit() {
    if(!source || insertPending.current)return;
    try {
      const pages=parsePageRange(range,source.getPageCount());
      const before=Number(position);
      if(!Number.isInteger(before)||before<1||before>pageCount+1)throw new Error(`Ekleme konumu 1 ile ${pageCount+1} arasında olmalı.`);
      insertPending.current=true;setLoading(true);setError('');
      if(await onInsert(source,pages,before-1)){setSource(null);setFileName('');setRange('')}
    } catch(error) {setError(error instanceof Error?error.message:'Sayfalar eklenemedi.')}
    finally {insertPending.current=false;setLoading(false)}
  }
  return <section className="sideSection" aria-labelledby="insert-title">
    <h2 id="insert-title">Başka PDF’den sayfa ekle</h2>
    <p className="hint">Kaynak dosyadan sayfaları seçip mevcut belgede eklenecek konumu belirleyin.</p>
    <label className={`btn filePicker${loading?' disabled':''}`}>Kaynak PDF seç<input type="file" accept="application/pdf,.pdf" disabled={loading} onChange={event=>{const file=event.currentTarget.files?.[0]||null;event.currentTarget.value='';void chooseFile(file)}}/></label>
    {fileName&&source&&<div className="fieldStack"><p className="sourceName">{fileName} · {source.getPageCount()} sayfa</p><label className="field">Kaynak sayfalar<input value={range} disabled={loading} placeholder="Örn. 1-3, 5" onChange={event=>setRange(event.target.value)}/></label><label className="field">Şu sayfadan önce ekle<input type="number" min="1" max={pageCount+1} value={position} disabled={loading} onChange={event=>setPosition(event.target.value)}/></label><span className="hint">Sona eklemek için {pageCount+1} yazın.</span><button type="button" className="btn primary" disabled={loading} onClick={()=>void submit()}>{loading?'Ekleniyor…':'Sayfaları ekle'}</button></div>}
    {loading&&!source&&<p className="hint" role="status">Kaynak PDF hazırlanıyor…</p>}
    {error&&<p className="fieldError" role="alert">{error}</p>}
  </section>;
}
