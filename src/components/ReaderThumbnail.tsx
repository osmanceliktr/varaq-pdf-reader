'use client';
import {useEffect,useRef,useState} from 'react';
import type {PDFDocumentProxy,RenderTask} from 'pdfjs-dist';

type Props={pdf:PDFDocumentProxy;page:number;currentPage:number;onSelect:(page:number)=>void};
export default function ReaderThumbnail({pdf,page,currentPage,onSelect}:Props){
 const canvas=useRef<HTMLCanvasElement>(null);const button=useRef<HTMLButtonElement>(null);const [visible,setVisible]=useState(false);
 useEffect(()=>{if(currentPage===page)button.current?.scrollIntoView({block:'nearest'})},[currentPage,page]);
 useEffect(()=>{const target=canvas.current;if(!target)return;if(!('IntersectionObserver' in window)){setVisible(true);return}const observer=new IntersectionObserver(entries=>setVisible(entries.some(entry=>entry.isIntersecting)),{rootMargin:'150px'});observer.observe(target);return()=>observer.disconnect()},[]);
 useEffect(()=>{const target=canvas.current;if(!target||!visible)return;let cancelled=false;let task:RenderTask|undefined;
 void(async()=>{try{const pdfPage=await pdf.getPage(page);if(cancelled)return;const base=pdfPage.getViewport({scale:1});const viewport=pdfPage.getViewport({scale:Math.min(100/base.width,140/base.height)});target.width=Math.ceil(viewport.width);target.height=Math.ceil(viewport.height);const context=target.getContext('2d');if(!context)return;task=pdfPage.render({canvas:target,canvasContext:context,viewport});await task.promise}catch(error){if(!cancelled)console.error(error)}})();
 return()=>{cancelled=true;task?.cancel();target.width=0;target.height=0}},[pdf,page,visible]);
 return <button ref={button} type="button" className="readerThumbnail" aria-label={`Sayfa ${page}`} aria-current={currentPage===page?'page':undefined} onClick={()=>onSelect(page)}><span><canvas ref={canvas}/></span><strong>{page}</strong></button>;
}
