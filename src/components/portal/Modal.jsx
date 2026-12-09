import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';

// ---------- modal ----------
/** Overlays render into the portal root (outside sticky bars) so they cover the whole screen. */
export const overlayRoot = () => document.querySelector('.portal') || document.body;

export function Modal({ title, onClose, children, wide, footer }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return createPortal(
    <div className="p-modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`p-modal__card ${wide ? 'is-wide' : ''}`}>
        <header>
          <h3>{title}</h3>
          <button className="p-icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="p-modal__body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>,
    overlayRoot(),
  );
}

export function Confirm({ text, onConfirm, onClose, danger = true, confirmLabel = 'Delete' }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      title="Please confirm"
      onClose={onClose}
      footer={
        <>
          <button className="p-btn p-btn--ghost" onClick={onClose}>Cancel</button>
          <button
            className={`p-btn ${danger ? 'p-btn--danger' : 'p-btn--primary'}`}
            disabled={busy}
            onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}
          >
            {busy ? <Loader2 size={16} className="spin" /> : null} {confirmLabel}
          </button>
        </>
      }
    >
      <p>{text}</p>
    </Modal>
  );
}
