'use client';
import {useRef, useState, type KeyboardEvent} from 'react';
import Menu, {type MenuEntry} from './Menu';

export type MenuDefinition = {label: string; entries: MenuEntry[]};
type OpenMenu = {index: number; x: number; y: number; keyboard: boolean};

const MENU_OFFSET = 2;

function MenuBar({menus}: {menus: MenuDefinition[]}) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<OpenMenu | null>(null);
  const trigger = (index: number) => root.current?.querySelectorAll<HTMLButtonElement>('.menuBarItem')[index];
  const show = (index: number, keyboard: boolean) => {
    const rect = trigger(index)?.getBoundingClientRect();
    if (rect) setOpen({index, x: rect.left, y: rect.bottom + MENU_OFFSET, keyboard});
  };
  const step = (index: number, direction: number) => (index + direction + menus.length) % menus.length;
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'ArrowDown') {event.preventDefault(); show(index, true)}
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      trigger(step(index, event.key === 'ArrowRight' ? 1 : -1))?.focus();
    }
  }
  return <div className="menuBar" role="menubar" aria-label="Uygulama menüsü" ref={root}>
    {menus.map((menu, index) => <button key={menu.label} type="button" className="menuBarItem" role="menuitem" aria-haspopup="menu" aria-expanded={open?.index === index}
      onClick={() => open?.index === index ? setOpen(null) : show(index, false)}
      onPointerEnter={() => {if (open && open.index !== index) show(index, false)}}
      onKeyDown={event => onKeyDown(event, index)}>{menu.label}</button>)}
    {open && <Menu key={open.index} entries={menus[open.index].entries} label={menus[open.index].label} x={open.x} y={open.y} focusFirst={open.keyboard} owner={root}
      onClose={restoreFocus => {const index = open.index; setOpen(null); if (restoreFocus) trigger(index)?.focus()}}
      onStep={direction => show(step(open.index, direction), true)}/>}
  </div>;
}

/** Custom title bar: drag region, application menu and the active document name. */
export default function TitleBar({menus, documentName}: {menus: MenuDefinition[]; documentName?: string}) {
  return <header className="titleBar">
    <img className="titleBarIcon" src="/app-logo.png" width={18} height={18} alt=""/>
    <span className="titleBarName">Varaq PDF</span>
    <MenuBar menus={menus}/>
    <span className="titleBarDocument" title={documentName}>{documentName}</span>
  </header>;
}
