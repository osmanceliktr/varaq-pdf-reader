'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Bookmark, LayoutGrid, Search, X } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { findMatches } from '../lib/pdf/search';
import { MAX_PANEL_WIDTH, MIN_PANEL_WIDTH, clampPanelWidth } from '../lib/preferences';
import ReaderThumbnail from './ReaderThumbnail';

export type ReaderPanelTab = 'thumbnails' | 'bookmarks' | 'search';
type Result = { page: number; count: number };
type Props = {
  pdf: PDFDocumentProxy;
  currentPage: number;
  query: string;
  onQueryChange: (query: string) => void;
  onPageChange: (page: number) => void;
  bookmarks: number[];
  onRemoveBookmark: (page: number) => void;
  tab: ReaderPanelTab;
  onTabChange: (tab: ReaderPanelTab) => void;
  width: number;
  onWidthChange: (width: number) => void;
  /** Incremented by Ctrl+F to move focus into the search field. */
  searchFocus: number;
};

const tabs = [
  { id: 'thumbnails', label: 'Sayfa önizlemeleri', icon: LayoutGrid },
  { id: 'bookmarks', label: 'Yer imleri', icon: Bookmark },
  { id: 'search', label: 'Belgede ara', icon: Search },
] as const;
const KEYBOARD_RESIZE_STEP = 16;

export default function ReaderPanel({pdf, currentPage, query, onQueryChange, onPageChange, bookmarks, onRemoveBookmark, tab, onTabChange, width, onWidthChange, searchFocus}: Props) {
  const [results, setResults] = useState<Result[]>([]);
  const [searched, setSearched] = useState(0);
  const [searchError, setSearchError] = useState(false);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let cancelled = false;
    setResults([]); setSearched(0); setSearchError(false);
    if (!query.trim()) return;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          for (let page = 1; page <= pdf.numPages; page++) {
            const content = await (await pdf.getPage(page)).getTextContent();
            if (cancelled) return;
            const text = content.items.map(item => 'str' in item ? item.str : '').join('');
            const count = findMatches(text, query).length;
            if (count) setResults(previous => [...previous, {page, count}]);
            setSearched(page);
          }
        } catch {
          if (!cancelled) setSearchError(true);
        }
      })();
    }, 300);
    return () => {cancelled = true; clearTimeout(timer)};
  }, [pdf, query]);
  useEffect(() => {if (tab === 'search') searchInput.current?.focus()}, [tab, searchFocus]);

  const shownWidth = dragWidth ?? width;
  const onResizeStart = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startWidth: shownWidth };
  };
  const onResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current) setDragWidth(clampPanelWidth(drag.current.startWidth + event.clientX - drag.current.startX));
  };
  const onResizeEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dragWidth !== null) onWidthChange(dragWidth);
    setDragWidth(null);
  };
  const onResizeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    onWidthChange(clampPanelWidth(width + (event.key === 'ArrowRight' ? KEYBOARD_RESIZE_STEP : -KEYBOARD_RESIZE_STEP)));
  };
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    onTabChange(next.id);
    document.getElementById(`reader-tab-${next.id}`)?.focus();
  };

  return <aside id="reader-panel" className="readerPanel" aria-label="Belge araçları" style={{width: shownWidth}}>
    <div className="panelTabs" role="tablist" aria-label="Belge araçları">
      {tabs.map((item, index) => <button key={item.id} type="button" id={`reader-tab-${item.id}`} className="iconButton" role="tab" aria-selected={tab === item.id} aria-controls="reader-panel-content" tabIndex={tab === item.id ? 0 : -1} aria-label={item.label} title={item.label} onClick={() => onTabChange(item.id)} onKeyDown={event => onTabKey(event, index)}><item.icon size={16}/></button>)}
    </div>
    <div id="reader-panel-content" className="panelContent" role="tabpanel" aria-labelledby={`reader-tab-${tab}`}>
      {tab === 'thumbnails' && <>
        <h2 className="panelTitle">Sayfa önizlemeleri</h2>
        <div className="readerThumbnails">{Array.from({length:pdf.numPages},(_,index)=><ReaderThumbnail key={index} pdf={pdf} page={index+1} currentPage={currentPage} onSelect={onPageChange}/>)}</div>
      </>}
      {tab === 'bookmarks' && <>
        <h2 className="panelTitle">Yer imleri</h2>
        {bookmarks.length === 0 && <p className="panelHint">Henüz yer imi yok.</p>}
        {bookmarks.map(bookmark => <div className="panelRow" key={bookmark}><button type="button" className="panelRowMain" aria-current={bookmark === currentPage ? 'page' : undefined} onClick={() => onPageChange(bookmark)}><Bookmark size={14} aria-hidden="true"/>Sayfa {bookmark}</button><button type="button" className="iconButton" aria-label={`Sayfa ${bookmark} yer imini sil`} title="Yer imini sil" onClick={() => onRemoveBookmark(bookmark)}><X size={14}/></button></div>)}
      </>}
      {tab === 'search' && <>
        <label className="panelTitle" htmlFor="pdf-search">Belgede ara</label>
        <input ref={searchInput} id="pdf-search" type="search" placeholder="Kelime veya ifade" value={query} onChange={event => onQueryChange(event.target.value)} />
        {query.trim() && <div className="panelSection" aria-live="polite">
          <h3 className="panelSubtitle">Arama sonuçları</h3>
          {searchError ? <p className="panelHint">Arama tamamlanamadı.</p> : searched < pdf.numPages ? <p className="panelHint">Aranıyor: {searched} / {pdf.numPages} sayfa</p> : results.length === 0 ? <p className="panelHint">Sonuç bulunamadı. Taranmış belgelerde metin olmayabilir.</p> : null}
          {results.map(result => <div className="panelRow" key={result.page}><button type="button" className="panelRowMain" aria-current={result.page === currentPage ? 'page' : undefined} onClick={() => onPageChange(result.page)}><span>Sayfa {result.page}</span><small>{result.count} sonuç</small></button></div>)}
        </div>}
      </>}
    </div>
    <div className={`panelResizer${dragWidth !== null ? ' dragging' : ''}`} role="separator" aria-orientation="vertical" aria-label="Panel genişliği" aria-valuemin={MIN_PANEL_WIDTH} aria-valuemax={MAX_PANEL_WIDTH} aria-valuenow={shownWidth} tabIndex={0} onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd} onKeyDown={onResizeKey}/>
  </aside>;
}
