'use client';
import {useEffect,useState} from 'react';
import type {PDFDocumentProxy} from 'pdfjs-dist';
import ReaderThumbnail from './ReaderThumbnail';

function Preview({file}:{file:File}){
 const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null);const [error,setError]=useState(false);
 useEffect(()=>{let cancelled=false;let task:{destroy:()=>Promise<void>}|undefined;void(async()=>{try{const js=await import('pdfjs-dist/legacy/build/pdf.mjs');if(cancelled)return;js.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';task=js.getDocument({data:await file.arrayBuffer()});const document=await (task as ReturnType<typeof js.getDocument>).promise;if(!cancelled)setPdf(document)}catch{if(!cancelled)setError(true)}})();return()=>{cancelled=true;void task?.destroy()}},[file]);
 return <div>{pdf?<><ReaderThumbnail pdf={pdf} page={1} currentPage={0} onSelect={()=>{}}/><small>{pdf.numPages} sayfa</small></>:<small>{error?'Önizleme açılamadı':'Önizleme hazırlanıyor…'}</small>}</div>
}
export default function MergeQueue({files,onChange,onMerge,onCancel,busy}:{files:File[];onChange:(files:File[])=>void;onMerge:()=>void;onCancel:()=>void;busy:boolean}){
 const [drag,setDrag]=useState<number|null>(null);
 const move=(from:number,to:number)=>{if(busy||to<0||to>=files.length)return;const next=[...files];const [item]=next.splice(from,1);next.splice(to,0,item);onChange(next)};
 return <section className="mergeQueue" aria-labelledby="merge-title"><h2 id="merge-title">Birleştirme sırası</h2><ol>{files.map((file,index)=><li key={`${file.name}-${file.size}-${file.lastModified}`} draggable={!busy} onDragStart={()=>setDrag(index)} onDragOver={event=>event.preventDefault()} onDrop={()=>{if(drag!==null)move(drag,index);setDrag(null)}}><Preview file={file}/><strong>{index+1}. {file.name}</strong><button type="button" className="btn subtle" disabled={busy||index===0} onClick={()=>move(index,index-1)}>Yukarı</button><button type="button" className="btn subtle" disabled={busy||index===files.length-1} onClick={()=>move(index,index+1)}>Aşağı</button><button type="button" className="btn subtle" disabled={busy} onClick={()=>onChange(files.filter((_,i)=>i!==index))}>Kaldır</button></li>)}</ol><div className="buttonRow"><button type="button" className="btn primary" disabled={busy||!files.length} title={files.length?undefined:'Birleştirmek için en az bir dosya gerekli'} onClick={onMerge}>Bu sırayla birleştir</button><button type="button" className="btn" disabled={busy} onClick={onCancel}>İptal</button></div></section>
}
