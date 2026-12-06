'use client';
import {useState, type KeyboardEvent} from 'react';
import {ArrowDown, ArrowUp, ChevronRight, FileImage, Files, Images, Minimize2, X} from 'lucide-react';
import {downloadBlob} from '../lib/zip';
import PageImageExport from './PageImageExport';
import {imagesToPdf,rewritePdf,type ImageInput} from '../lib/pdf/tools';

type Compression = {original:number; result:Uint8Array; name:string};
const tools = [
  {id: 'images', label: 'Görsellerden PDF', icon: Images},
  {id: 'compress', label: 'PDF boyutunu azalt', icon: Minimize2},
  {id: 'export', label: 'PDF sayfasını görsele dönüştür', icon: FileImage},
] as const;
type ToolId = typeof tools[number]['id'];

const download=(bytes:Uint8Array,name:string)=>downloadBlob(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),name);
function readableSize(bytes:number) {return new Intl.NumberFormat('tr-TR',{maximumFractionDigits:1}).format(bytes/1024)+' KB'}
export default function PdfTools({onOpenEditor}:{onOpenEditor:()=>void}){
  const [active,setActive]=useState<ToolId>('images');
  const [images,setImages]=useState<File[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [compression,setCompression]=useState<Compression|null>(null);
  const [resultText,setResultText]=useState('');
  const [imagesResult,setImagesResult]=useState('');
  const [pdfFile,setPdfFile]=useState<File|null>(null);
  const move=(index:number,direction:number)=>{setImages(previous=>{const next=[...previous];const destination=index+direction;if(destination<0||destination>=next.length)return previous;[next[index],next[destination]]=[next[destination],next[index]];return next})};
  const createImages=async()=>{if(!images.length||busy)return;setBusy(true);setError('');setImagesResult('');try{
    const inputs:ImageInput[]=[];
    for(const file of images){const bytes=new Uint8Array(await file.arrayBuffer());const png=bytes.length>=8&&[137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value);const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;if(!png&&!jpeg)throw new Error(`${file.name}: yalnızca PNG ve JPG dosyaları desteklenir.`);inputs.push({bytes,type:png?'png':'jpeg'})}
    const saved=await download(await imagesToPdf(inputs),'gorseller.pdf');setImagesResult(saved?'Dosya kaydedildi.':'Kaydetme iptal edildi.');
  }catch(e){setError(e instanceof Error?e.message:'PDF oluşturulamadı.')}finally{setBusy(false)}};

  const compress=async()=>{if(!pdfFile||busy)return;setBusy(true);setError('');setCompression(null);setResultText('');try{
    const original=new Uint8Array(await pdfFile.arrayBuffer());const result=await rewritePdf(original);
    if(result.byteLength>=original.byteLength){setResultText(`Dosya küçülmedi: özgün ${readableSize(original.byteLength)}, işlem sonucu ${readableSize(result.byteLength)}.`);return}
    setCompression({original:original.byteLength,result,name:pdfFile.name.replace(/\.pdf$/i,'')+'-kucuk.pdf'});
  }catch{setError('PDF işlenemedi. Şifreli veya bozuk dosyalar desteklenmiyor.')}finally{setBusy(false)}};

  const onTabKey=(event:KeyboardEvent<HTMLButtonElement>,index:number)=>{
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    event.preventDefault();
    const next=tools[(index+(event.key==='ArrowDown'?1:-1)+tools.length)%tools.length];
    setActive(next.id);document.getElementById(`tool-tab-${next.id}`)?.focus();
  };
  const panel=(id:ToolId)=>({id:`tool-panel-${id}`,className:'detailPanel',role:'tabpanel',hidden:active!==id,'aria-labelledby':`tool-tab-${id}`} as const);

  return <section className="screen masterDetail">
    <aside className="masterPane" aria-label="PDF araçları">
      <h1 className="paneTitle">PDF araçları</h1>
      <div className="masterList" role="tablist" aria-orientation="vertical" aria-label="PDF araçları">
        {tools.map((tool,index)=><button key={tool.id} type="button" id={`tool-tab-${tool.id}`} className="masterItem" role="tab" aria-selected={active===tool.id} aria-controls={`tool-panel-${tool.id}`} tabIndex={active===tool.id?0:-1} onClick={()=>setActive(tool.id)} onKeyDown={event=>onTabKey(event,index)}><tool.icon size={16}/><span>{tool.label}</span></button>)}
      </div>
      <h2 className="paneGroup">PDF Düzenle</h2>
      <button type="button" className="masterItem" onClick={onOpenEditor}><Files size={16}/><span>Birleştir, böl, döndür, sırala</span><ChevronRight size={14} aria-hidden="true"/></button>
    </aside>
    <div className="detailPane">
      {error&&<div className="infoBar danger" role="alert"><span className="infoBarMessage">{error}</span><button type="button" className="iconButton" aria-label="Hatayı kapat" onClick={()=>setError('')}><X size={14}/></button></div>}
      <section {...panel('images')}>
        <h2>Görsellerden PDF</h2>
        <p className="hint">JPG veya PNG dosyalarını seçin ve sıralayın. Her görsel ayrı bir sayfa olur.</p>
        <ol className="steps">
          <li><h3>Görselleri seç</h3><label className={`btn filePicker${busy?' disabled':''}`}>Görselleri seç<input type="file" multiple accept="image/jpeg,image/png,.jpg,.jpeg,.png" disabled={busy} onChange={event=>{setImages(Array.from(event.currentTarget.files||[]));event.currentTarget.value='';setError('');setImagesResult('')}}/></label></li>
          <li><h3>Sırayı düzenle</h3>{images.length>0?<ol className="fileList">{images.map((file,index)=><li key={`${file.name}-${file.size}-${index}`}><span>{file.name}</span><button type="button" className="iconButton" aria-label={`${file.name} yukarı taşı`} title="Yukarı taşı" disabled={busy||index===0} onClick={()=>move(index,-1)}><ArrowUp size={14}/></button><button type="button" className="iconButton" aria-label={`${file.name} aşağı taşı`} title="Aşağı taşı" disabled={busy||index===images.length-1} onClick={()=>move(index,1)}><ArrowDown size={14}/></button><button type="button" className="iconButton" aria-label={`${file.name} kaldır`} title="Kaldır" disabled={busy} onClick={()=>setImages(previous=>previous.filter((_,i)=>i!==index))}><X size={14}/></button></li>)}</ol>:<p className="hint">Henüz görsel seçilmedi.</p>}</li>
          <li><h3>PDF oluştur</h3><button type="button" className="btn primary" disabled={busy||!images.length} title={images.length?undefined:'Önce en az bir görsel seçin'} onClick={()=>void createImages()}>PDF oluştur ve indir</button></li>
        </ol>
        {imagesResult&&<p className="resultText" role="status">{imagesResult}</p>}
      </section>
      <section {...panel('compress')}>
        <h2>PDF boyutunu azalt</h2>
        <p className="hint">Dosya, görsellerin çözünürlüğü değiştirilmeden yeniden kaydedilir. Her dosya küçülmeyebilir. Gelişmiş PDF özellikleri değişebilir; dijital imzalar geçersiz olabilir.</p>
        <ol className="steps">
          <li><h3>PDF seç</h3><label className={`btn filePicker${busy?' disabled':''}`}>PDF seç<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={event=>{setPdfFile(event.currentTarget.files?.[0]||null);event.currentTarget.value='';setCompression(null);setResultText('');setError('')}}/></label>{pdfFile&&<p className="sourceName">{pdfFile.name} · {readableSize(pdfFile.size)}</p>}</li>
          <li><h3>Boyutu kontrol et</h3><button type="button" className="btn" disabled={busy||!pdfFile} title={pdfFile?undefined:'Önce bir PDF seçin'} onClick={()=>void compress()}>{busy?'İşleniyor…':'Boyutu kontrol et'}</button></li>
          <li><h3>Sonuç</h3>{resultText&&<p className="resultText" role="status">{resultText}</p>}{compression?<div role="status"><p className="resultText">{readableSize(compression.original)} → {readableSize(compression.result.byteLength)} · %{((1-compression.result.byteLength/compression.original)*100).toLocaleString('tr-TR',{maximumFractionDigits:1})} daha küçük</p><button type="button" className="btn primary" onClick={()=>{if(busy)return;setBusy(true);void download(compression.result,compression.name).then(saved=>setResultText(saved?'Dosya kaydedildi.':'Kaydetme iptal edildi.')).catch(()=>setError('Dosya kaydedilemedi.')).finally(()=>setBusy(false))}}>Yeni PDF’yi indir</button></div>:!resultText&&<p className="hint">Kontrol tamamlandığında sonuç burada görünür.</p>}</li>
        </ol>
      </section>
      <section {...panel('export')}><PageImageExport/></section>
    </div>
  </section>;
}
