import { useEffect, useState, type ReactNode } from 'react';
import type { Status } from '../lib/due';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const STATUS_TEXT: Record<Status, string> = { overdue: 'Vencido', soon: 'Pronto', ok: 'Al día', unknown: 'Sin datos' };

export const StatusChip = ({ status }: { status: Status }) => <span className={`chip chip-${status}`}>{STATUS_TEXT[status]}</span>;

export function Progress({ value, status }: { value: number | null; status: Status }) {
  if (value == null) return null;
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={`progress progress-${status}`} aria-hidden>
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}

export function useObjectURL(blob: Blob | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return setUrl(null);
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function BlobImg({ blob, alt, className }: { blob: Blob; alt: string; className?: string }) {
  const url = useObjectURL(blob);
  return url ? <img src={url} alt={alt} className={className} /> : null;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/** Convierte el valor de un <input type=number> en número o null. */
export const num = (s: string): number | null => {
  if (s.trim() === '') return null;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
