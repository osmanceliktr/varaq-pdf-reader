'use client';
import {useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject} from 'react';
import {Check} from 'lucide-react';

export type MenuEntry =
  | {separator: true}
  | {separator?: false; label: string; shortcut?: string; onSelect: () => void; disabled?: boolean; checked?: boolean; danger?: boolean};

type Props = {
  entries: MenuEntry[];
  /** Preferred top-left corner in viewport coordinates; the menu is nudged to stay on screen. */
  x: number;
  y: number;
  label: string;
  /** Called with true when focus should return to whatever opened the menu. */
  onClose: (restoreFocus: boolean) => void;
  /** Focus the first item on open (keyboard invocation) instead of the menu itself. */
  focusFirst?: boolean;
  /** Clicks inside this element are left to its own handlers, e.g. the button that toggles the menu. */
  owner?: RefObject<HTMLElement | null>;
  /** Left/right arrow handling for menu bars. */
  onStep?: (direction: 1 | -1) => void;
};

const EDGE_MARGIN = 4;

/** Popup used for the menu bar, context menus and dropdowns. */
export default function Menu({entries, x, y, label, onClose, focusFirst = false, owner, onStep}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const [position, setPosition] = useState({left: x, top: y});

  useLayoutEffect(() => {
    const element = host.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    setPosition({
      left: Math.max(EDGE_MARGIN, Math.min(x, window.innerWidth - rect.width - EDGE_MARGIN)),
      top: Math.max(EDGE_MARGIN, Math.min(y, window.innerHeight - rect.height - EDGE_MARGIN)),
    });
    const first = focusFirst ? element.querySelector<HTMLButtonElement>('button:not(:disabled)') : null;
    (first ?? element).focus();
  }, [x, y, focusFirst]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (host.current?.contains(target) || owner?.current?.contains(target)) return;
      close.current(false);
    };
    const dismiss = () => close.current(false);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('blur', dismiss);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('blur', dismiss);
      window.removeEventListener('resize', dismiss);
    };
  }, [owner]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Keep application shortcuts (page navigation, delete, …) from reacting while a menu is open.
    event.stopPropagation();
    const items = Array.from(host.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const focus = (index: number) => {event.preventDefault(); items[index]?.focus()};
    if (event.key === 'ArrowDown') focus((current + 1) % items.length);
    else if (event.key === 'ArrowUp') focus((current <= 0 ? items.length : current) - 1);
    else if (event.key === 'Home') focus(0);
    else if (event.key === 'End') focus(items.length - 1);
    else if (event.key === 'Escape' || event.key === 'Tab') {event.preventDefault(); onClose(true)}
    else if (onStep && event.key === 'ArrowRight') {event.preventDefault(); onStep(1)}
    else if (onStep && event.key === 'ArrowLeft') {event.preventDefault(); onStep(-1)}
  }

  return <div ref={host} className="menu" role="menu" aria-label={label} tabIndex={-1} style={position} onKeyDown={onKeyDown} onContextMenu={event => event.preventDefault()}>
    {entries.map((entry, index) => entry.separator
      ? <div key={index} className="menuSeparator" role="separator"/>
      : <button key={index} type="button" className={`menuItem${entry.danger ? ' danger' : ''}`} role={entry.checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={entry.checked} disabled={entry.disabled} onClick={() => {onClose(false); entry.onSelect()}}>
          {entry.checked && <Check className="menuCheck" size={14} aria-hidden="true"/>}
          <span>{entry.label}</span>
          {entry.shortcut && <span className="menuShortcut">{entry.shortcut}</span>}
        </button>)}
  </div>;
}
