'use client';
import {useEffect,useRef,useState} from 'react';
import type {Doc} from '../lib/storage';
import {saveCover} from '../lib/storage';

// Covers are rendered at twice their largest display size so they stay sharp on high-DPI screens.
const COVER_MAX_WIDTH=240;const COVER_MAX_HEIGHT=312;
export default function DocumentCover({doc,large=false}:{doc:Doc;large?:boolean}){
 const host=useRef<HTMLSpanElement>(null);const [visible,setVisible]=useState(false);const [url,setUrl]=useState('');
 useEffect(()=>{if(!host.current)return;const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect()}},{rootMargin:'150px'});observer.observe(host.current);return()=>observer.disconnect()},[]);
 useEffect(()=>{if(!visible)return;let cancelled=false;let objectUrl='';let task:{destroy:()=>Promise<void>}|undefined;void(async()=>{try{let cover=doc.cover;if(!cover){const js=await import('pdfjs-dist/legacy/build/pdf.mjs');if(cancelled)return;js.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';const loading=js.getDocument({data:await doc.blob.arrayBuffer()});task=loading;const pdf=await loading.promise;if(cancelled)return;const page=await pdf.getPage(1);const base=page.getViewport({scale:1});const viewport=page.getViewport({scale:Math.min(COVER_MAX_WIDTH/base.width,COVER_MAX_HEIGHT/base.height)});const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);const context=canvas.getContext('2d');if(!context)return;await page.render({canvas,canvasContext:context,viewport}).promise;cover=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))||undefined;canvas.width=0;canvas.height=0;if(cover&&!cancelled)await saveCover(doc.id,cover)}if(cover&&!cancelled){objectUrl=URL.createObjectURL(cover);setUrl(objectUrl)}}catch{ /* Keep the PDF fallback when preview is unavailable. */ }finally{await task?.destroy()}})();return()=>{cancelled=true;if(objectUrl)URL.revokeObjectURL(objectUrl)}},[doc.id,doc.blob,doc.cover,visible]);
 return <span className={large?"documentCover large":"documentCover"} ref={host}>{url?<img src={url} alt=""/>:<span>PDF</span>}</span>
}
