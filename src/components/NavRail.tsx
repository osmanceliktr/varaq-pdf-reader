'use client';
import type {ComponentType} from 'react';
import {Menu as MenuIcon} from 'lucide-react';

export type RailItem<T extends string> = {id: T; label: string; icon: ComponentType<{size?: number}>; bottom?: boolean};
type Props<T extends string> = {items: RailItem<T>[]; active: T; expanded: boolean; onNavigate: (id: T) => void; onToggle: () => void};

const ICON_SIZE = 18;

/** Vertical icon rail; labels appear as tooltips until the rail is expanded. */
export default function NavRail<T extends string>({items, active, expanded, onNavigate, onToggle}: Props<T>) {
  const toggleLabel = expanded ? 'Gezinti çubuğunu daralt' : 'Gezinti çubuğunu genişlet';
  const render = (item: RailItem<T>) => <button key={item.id} type="button" className="railItem" aria-current={active === item.id ? 'page' : undefined} aria-label={item.label} data-tooltip={item.label} onClick={() => onNavigate(item.id)}>
    <item.icon size={ICON_SIZE}/><span className="railLabel" aria-hidden="true">{item.label}</span>
  </button>;
  return <nav className={`navRail${expanded ? ' expanded' : ''}`} aria-label="Ana gezinti">
    <button type="button" className="railItem" aria-expanded={expanded} aria-label={toggleLabel} data-tooltip={toggleLabel} onClick={onToggle}><MenuIcon size={ICON_SIZE}/></button>
    {items.filter(item => !item.bottom).map(render)}
    <span className="railSpacer"/>
    {items.filter(item => item.bottom).map(render)}
  </nav>;
}
