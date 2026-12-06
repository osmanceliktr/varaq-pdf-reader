'use client';
import {useEffect} from 'react';
import {X} from 'lucide-react';

export type ToastMessage = {id: number; message: string; actionLabel?: string; onAction?: () => void};

const DISMISS_AFTER_MS = 3500;
const DISMISS_AFTER_ACTION_MS = 7000;

/** Transient confirmation above the status bar, optionally with one action such as "Geri al". */
export default function Toast({toast, onDismiss}: {toast: ToastMessage | null; onDismiss: () => void}) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, toast.onAction ? DISMISS_AFTER_ACTION_MS : DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);
  return <div className="toastHost" role="status" aria-live="polite">
    {toast && <div className="toast" key={toast.id}>
      <span className="toastMessage">{toast.message}</span>
      {toast.onAction && <button type="button" className="btn subtle accent" onClick={() => {toast.onAction?.(); onDismiss()}}>{toast.actionLabel}</button>}
      <button type="button" className="iconButton" aria-label="Bildirimi kapat" onClick={onDismiss}><X size={14}/></button>
    </div>}
  </div>;
}
