'use client';
import {useEffect, useRef, useState} from 'react';
import {DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent} from '@dnd-kit/core';
import {SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable} from '@dnd-kit/sortable';
import {GripVertical} from 'lucide-react';
import type {PDFDocument} from 'pdf-lib';
import type {PDFDocumentProxy} from 'pdfjs-dist';

type Props = {document:PDFDocument; revision:number; selected:number[]; onSelect:(index:number,extendRange:boolean)=>void; onMove:(from:number,to:number)=>void};
function PageCard({pdf,index,selected,onSelect}:{pdf:PDFDocumentProxy|null;index:number;selected:boolean;onSelect:(extendRange:boolean)=>void}) {
  const {attributes,listeners,setNodeRef,transform,transition,isDragging}=useSortable({id:index});
  const canvas=useRef<HTMLCanvasElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const element=canvas.current;
    if(!element)return;
    if(!('IntersectionObserver' in window)){setVisible(true);return}
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect()}},{rootMargin:'200px'});
    observer.observe(element);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!pdf||!visible||!canvas.current)return;
    let cancelled=false;let task:{cancel:()=>void}|undefined;
    void(async()=>{try{const page=await pdf.getPage(index+1);if(cancelled||!canvas.current)return;const viewport=page.getViewport({scale:Math.min(130/page.getViewport({scale:1}).width,0.5)});const target=canvas.current;target.width=viewport.width;target.height=viewport.height;const context=target.getContext('2d');if(!context)return;task=page.render({canvas:target,canvasContext:context,viewport});await (task as ReturnType<typeof page.render>).promise}catch(error){if(!cancelled)console.error(error)}})();
    return()=>{cancelled=true;task?.cancel()};
  },[pdf,index,visible]);
  return <div ref={setNodeRef} style={{transform:transform?`translate3d(${transform.x}px, ${transform.y}px, 0) scaleX(${transform.scaleX}) scaleY(${transform.scaleY})`:undefined,transition,opacity:isDragging?0.55:1}} className={`editorPage ${selected?'selected':''}`}>
    <button type="button" className="dragHandle" {...attributes} {...listeners} aria-label={`Sayfa ${index+1} sırasını değiştir`} title="Sürükleyerek taşı"><GripVertical size={16}/></button>
    <button type="button" className="pageSelect" aria-pressed={selected} onClick={event=>onSelect(event.shiftKey)}><span className="thumbnail"><canvas ref={canvas}/></span><strong>Sayfa {index+1}</strong><span>{selected?'Seçildi':'Seç'}</span></button>
  </div>;
}
export default function EditorPageGrid({document,revision,selected,onSelect,onMove}:Props){
  const [pdf,setPdf]=useState<PDFDocumentProxy|null>(null);
  const [previewError,setPreviewError]=useState(false);
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
  const count=document.getPageCount();
  useEffect(()=>{
    let cancelled=false;let task: {destroy:()=>Promise<void>}|undefined;
    setPdf(null);setPreviewError(false);
    void(async()=>{try{const bytes=await document.save();const js=await import('pdfjs-dist/legacy/build/pdf.mjs');if(cancelled)return;js.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';const loading=js.getDocument({data:bytes});task=loading;const result=await loading.promise;if(!cancelled)setPdf(result)}catch{if(!cancelled)setPreviewError(true)}})();
    return()=>{cancelled=true;if(task)void task.destroy()};
  },[document,revision]);
  function finish(event:DragEndEvent){if(event.over&&event.active.id!==event.over.id)onMove(Number(event.active.id),Number(event.over.id))}
  const indices=Array.from({length:count},(_,index)=>index);
  return <>{previewError&&<p className="fieldError" role="alert">Sayfa önizlemeleri oluşturulamadı.</p>}<DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={finish} accessibility={{screenReaderInstructions:{draggable:"Sayfayı taşımak için boşluk tuşuna basın, ok tuşlarıyla konumu seçin ve tekrar boşluk tuşuna basın."},announcements:{
    onDragStart:({active})=>`Sayfa ${Number(active.id)+1} taşınıyor.`,
    onDragOver:({over})=>over?`${Number(over.id)+1}. konumda.`:'Sayfa listenin dışında.',
    onDragEnd:({over})=>over?`Sayfa ${Number(over.id)+1}. konuma bırakıldı.`:'Taşıma iptal edildi.',
    onDragCancel:()=> 'Taşıma iptal edildi.'
  }}}><SortableContext items={indices} strategy={rectSortingStrategy}><div className="pageGrid">{indices.map(index=><PageCard key={index} pdf={pdf} index={index} selected={selected.includes(index)} onSelect={extendRange=>onSelect(index,extendRange)}/>)}</div></SortableContext></DndContext></>;
}
