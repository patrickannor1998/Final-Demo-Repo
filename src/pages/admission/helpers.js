import '../../styles/admission.css';

export const DRAFT_KEY = 'schooltrack_admission_draft';

export const LAST_REF_KEY = 'schooltrack_admission_ref';

// Server timestamps are UTC ("2026-12-08 15:26:00"); plain dates ("2027-01-14") are calendar days.
const toDate = (v) => {
  const s = String(v);
  if (s.length <= 10) return new Date(`${s}T12:00:00`);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.replace(' ', 'T')}Z`);
};

export const fmtDate = (iso, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => (iso ? toDate(iso).toLocaleString('en-GB', opts) : '—');

export const fmtSize = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export const ageOn = (dob) => {
  if (!dob) return null;
  const d = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const n = new Date();
  let y = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) y--;
  return y;
};

export const digits = (v) => String(v || '').replace(/\D/g, '');
