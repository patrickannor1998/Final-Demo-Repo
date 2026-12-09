

// Phone number → tel: link. "+233 (0) 24 000 0000" → "tel:+233240000000"; "024 123 4567" stays local.
export function telHref(phone) {
  const v = String(phone || '').replace(/\(0\)/g, '').replace(/[^+\d]/g, '');
  return `tel:${v}`;
}

// ---------- formatting ----------
export const fmtDate = (d, opts = {}) =>
  d ? new Date(String(d).length <= 10 ? `${d}T12:00:00` : d.replace(' ', 'T')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...opts }) : '—';

export const fmtDay = (d) => fmtDate(d, { weekday: 'short', year: undefined });

export const fmtDateTime = (d) =>
  d ? new Date(d.includes('T') ? d : `${d.replace(' ', 'T')}Z`).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const timeAgo = (d) => {
  if (!d) return '';
  const t = new Date(d.includes('T') ? d : `${d.replace(' ', 'T')}Z`).getTime();
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.round(s / 86400)} d ago`;
  return fmtDate(d);
};

export const initials = (name = '') => name.replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
