import { useEffect } from 'react';

/** Calls `onDismiss` on a click outside `ref` or when Escape is pressed. */
export function useDismiss(ref, onDismiss) {
  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onDismiss('outside'); };
    const onKey = (e) => { if (e.key === 'Escape') onDismiss('escape'); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, onDismiss]);
}
