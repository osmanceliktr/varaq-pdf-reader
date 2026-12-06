'use client';
import {useEffect, useRef, useState, type KeyboardEvent, type MouseEvent} from 'react';
import {FilePlus2, Files, LayoutGrid, LibraryBig, List, Search, SearchX, Star, Trash2, Wrench} from 'lucide-react';
import type {Doc} from '../lib/storage';
import {lastActivity, readableFileSize, visibleDocuments} from '../lib/library';
import type {LibrarySort, LibraryView} from '../lib/preferences';
import DocumentCover from './DocumentCover';
import Menu from './Menu';

type Props = {
  docs: Doc[];
  query: string;
  onQueryChange: (query: string) => void;
  view: LibraryView;
  onViewChange: (view: LibraryView) => void;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  onOpen: (doc: Doc) => void;
  onRemove: (doc: Doc) => void;
  onToggleFavorite: (doc: Doc) => void;
  onAdd: () => void;
  onEdit: () => void;
  onTools: () => void;
  /** Incremented by the Ctrl+K shortcut to move focus into the search box. */
  searchFocus: number;
};

const dateFormat: Intl.DateTimeFormatOptions = {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false};
const sortLabels: Record<LibrarySort, string> = {opened: 'Son açılış', name: 'Ad', size: 'Boyut'};
const openedText = (doc: Doc) => lastActivity(doc) > 0 ? new Date(lastActivity(doc)).toLocaleString('tr-TR', dateFormat) : 'Henüz okuma geçmişi yok';

export default function Library({docs, query, onQueryChange, view, onViewChange, sort, onSortChange, onOpen, onRemove, onToggleFavorite, onAdd, onEdit, onTools, searchFocus}: Props) {
  const search = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pendingRemoval, setPendingRemoval] = useState<Doc | null>(null);
  const removalOrigin = useRef<HTMLElement | null>(null);
  const requestRemoval = (doc: Doc) => {
    removalOrigin.current = menu?.origin ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setPendingRemoval(doc);
  };
  useEffect(() => {
    if (pendingRemoval) dialog.current?.showModal();
  }, [pendingRemoval]);
  const closeRemoval = () => {
    dialog.current?.close();
    setPendingRemoval(null);
    if (removalOrigin.current?.isConnected) removalOrigin.current.focus();
    else search.current?.focus();
  };
  const [menu, setMenu] = useState<{doc: Doc; x: number; y: number; origin: HTMLElement} | null>(null);
  useEffect(() => {if (searchFocus > 0) {search.current?.focus(); search.current?.select()}}, [searchFocus]);
  const visible = visibleDocuments(docs, query, sort);

  const itemProps = (doc: Doc) => ({
    tabIndex: 0,
    onDoubleClick: () => onOpen(doc),
    onContextMenu: (event: MouseEvent<HTMLLIElement>) => {event.preventDefault(); setMenu({doc, x: event.clientX, y: event.clientY, origin: event.currentTarget})},
    onKeyDown: (event: KeyboardEvent<HTMLLIElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === 'Enter') {event.preventDefault(); onOpen(doc)}
      else if (event.key === 'Delete') {event.preventDefault(); requestRemoval(doc)}
      else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {event.preventDefault(); (event.currentTarget.nextElementSibling as HTMLElement | null)?.focus()}
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {event.preventDefault(); (event.currentTarget.previousElementSibling as HTMLElement | null)?.focus()}
    },
  });
  const actions = (doc: Doc) => <span className={`itemActions${doc.favorite ? ' hasFavorite' : ''}`}>
    <button type="button" className="iconButton favoriteButton" aria-pressed={!!doc.favorite} aria-label={`${doc.name}: ${doc.favorite ? 'Favorilerden çıkar' : 'Favoriye ekle'}`} title={doc.favorite ? 'Favorilerden çıkar' : 'Favoriye ekle'} onDoubleClick={event => event.stopPropagation()} onClick={() => onToggleFavorite(doc)}><Star size={16} fill={doc.favorite ? 'currentColor' : 'none'}/></button>
    <button type="button" className="btn" onClick={() => onOpen(doc)}>Aç</button>
    <button type="button" className="iconButton" aria-label={`${doc.name} dosyasını kaldır`} title="Listeden kaldır" onClick={() => requestRemoval(doc)}><Trash2 size={16}/></button>
  </span>;
  const columnHeader = (id: LibrarySort) => <button type="button" className="columnHeader" aria-pressed={sort === id} onClick={() => onSortChange(id)}>{sortLabels[id]}</button>;

  return <section className="screen">
    <div className="commandBar" role="toolbar" aria-label="Kitaplık komutları">
      <button type="button" className="btn primary" title="PDF ekle (Ctrl+O)" onClick={onAdd}><FilePlus2 size={16}/>PDF ekle<kbd>Ctrl+O</kbd></button>
      <span className="separator" role="separator" aria-orientation="vertical"/>
      <button type="button" className="btn subtle" onClick={onEdit}><Files size={16}/>PDF düzenle veya birleştir</button>
      <button type="button" className="btn subtle" onClick={onTools}><Wrench size={16}/>PDF araçları</button>
      <span className="spacer"/>
      <label className="searchBox"><Search size={14} aria-hidden="true"/><input ref={search} type="search" aria-label="Dosya adıyla ara" placeholder="Dosya adıyla ara" title="Dosya adıyla ara (Ctrl+K)" value={query} onChange={event => onQueryChange(event.target.value)}/><kbd>Ctrl+K</kbd></label>
      <select aria-label="Sıralama" title="Sıralama" value={sort} onChange={event => onSortChange(event.target.value as LibrarySort)}>
        {(Object.keys(sortLabels) as LibrarySort[]).map(id => <option key={id} value={id}>{sortLabels[id]}</option>)}
      </select>
      <span className="segmented" role="group" aria-label="Görünüm">
        <button type="button" className="iconButton" aria-pressed={view === 'list'} aria-label="Liste görünümü" title="Liste görünümü" onClick={() => onViewChange('list')}><List size={16}/></button>
        <button type="button" className="iconButton" aria-pressed={view === 'grid'} aria-label="Izgara görünümü" title="Izgara görünümü" onClick={() => onViewChange('grid')}><LayoutGrid size={16}/></button>
      </span>
    </div>
    <div className="screenBody">
      <div className="paneHeader"><h1>PDF kitaplığım</h1><span>{docs.length} belge</span></div>
      {docs.length === 0 ? <div className="emptyState">
        <LibraryBig size={32} aria-hidden="true"/>
        <h2>Kitaplığınız boş</h2>
        <p>Bir PDF ekleyin veya dosyaları bu pencereye sürükleyip bırakın.</p>
        <button type="button" className="btn primary large" onClick={onAdd}><FilePlus2 size={16}/>PDF ekle</button>
      </div> : visible.length === 0 ? <div className="emptyState">
        <SearchX size={32} aria-hidden="true"/>
        <h2>Sonuç bulunamadı</h2>
        <p>“{query}” ile eşleşen bir dosya adı yok.</p>
        <button type="button" className="btn" onClick={() => onQueryChange('')}>Aramayı temizle</button>
      </div> : view === 'list' ? <div className="docTable">
        <div className="docTableHead"><span/>{columnHeader('name')}<span>Sayfa</span>{columnHeader('opened')}{columnHeader('size')}<span/></div>
        <ul className="docList">{visible.map(doc => <li className="docRow" key={doc.id} {...itemProps(doc)}>
          <button type="button" className="docCoverButton" aria-label={`${doc.name} dosyasını aç`} onClick={() => onOpen(doc)} onDoubleClick={event => event.stopPropagation()}><DocumentCover doc={doc}/></button>
          <button type="button" className="docName docOpenButton" title={doc.name} onClick={() => onOpen(doc)} onDoubleClick={event => event.stopPropagation()}>{doc.name}</button>
          <span>{doc.pages} sayfa</span>
          <span>{openedText(doc)}</span>
          <span>{readableFileSize(doc.blob.size)}</span>
          {actions(doc)}
        </li>)}</ul>
      </div> : <ul className="docGrid">{visible.map(doc => <li className="docCard" key={doc.id} {...itemProps(doc)}>
        <button type="button" className="docCoverButton large" aria-label={`${doc.name} dosyasını aç`} onClick={() => onOpen(doc)} onDoubleClick={event => event.stopPropagation()}><DocumentCover doc={doc} large/></button>
        <button type="button" className="docName docOpenButton" title={doc.name} onClick={() => onOpen(doc)} onDoubleClick={event => event.stopPropagation()}>{doc.name}</button>
        <span className="docMeta">{doc.pages} sayfa · {readableFileSize(doc.blob.size)}</span>
        {actions(doc)}
      </li>)}</ul>}
    </div>
    {menu && <Menu label={menu.doc.name} x={menu.x} y={menu.y} focusFirst
      entries={[{label: 'Aç', shortcut: 'Enter', onSelect: () => onOpen(menu.doc)}, {label: menu.doc.favorite ? 'Favorilerden çıkar' : 'Favoriye ekle', onSelect: () => onToggleFavorite(menu.doc)}, {separator: true}, {label: 'Listeden kaldır', shortcut: 'Delete', danger: true, onSelect: () => requestRemoval(menu.doc)}]}
      onClose={restoreFocus => {const origin = menu.origin; setMenu(null); if (restoreFocus) origin.focus()}}/>}
    <dialog ref={dialog} className="removalDialog" role="alertdialog" aria-labelledby="removalTitle" aria-describedby="removalDescription" onCancel={event => {event.preventDefault(); closeRemoval()}} onKeyDown={event => event.stopPropagation()}>
      <div className="removalDialogIcon"><Trash2 size={24} aria-hidden="true"/></div>
      <h2 id="removalTitle">Dosya kitaplıktan kaldırılsın mı?</h2>
      <p className="removalDialogName" title={pendingRemoval?.name}>{pendingRemoval?.name}</p>
      <p id="removalDescription">Bu PDF ve okuma bilgileri kitaplığınızdan kaldırılacak. Bilgisayarınızdaki orijinal dosya silinmez.</p>
      <div className="removalDialogActions">
        <button type="button" className="btn" autoFocus onClick={closeRemoval}>Vazgeç</button>
        <button type="button" className="btn removalConfirm" onClick={() => {if (pendingRemoval) onRemove(pendingRemoval); closeRemoval()}}><Trash2 size={16} aria-hidden="true"/>Kaldır</button>
      </div>
    </dialog>
  </section>;
}
