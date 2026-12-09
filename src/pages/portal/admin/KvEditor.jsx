import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { useToast } from '../../../components/portal/Toast';
import { Card, ErrorNote, Loading, PageHeader } from '../../../components/portal/ui';
import { useApi } from '../../../hooks/useApi';
import { TERMS } from './helpers';
import { api } from '../../../services/api';

// ---------------- website content & settings ----------------
export const SITE_FIELDS = [
  ['hero_badge', 'Hero badge text'], ['hero_heading', 'Hero heading', 'textarea'], ['hero_text', 'Hero paragraph', 'textarea'],
  ['hero_script_1', 'Hero script line 1'], ['hero_script_2', 'Hero script line 2'], ['about_text', 'About section text', 'textarea'],
  ['cta_heading', 'Call-to-action heading'], ['admissions_label', 'Admissions banner label'], ['location', 'Location (short)'],
  ['address', 'Full address'], ['phone', 'Main phone'], ['phone_alt', 'Other phone'], ['email', 'Public email', 'email'], ['hours', 'Office hours'],
  ['video_url', 'School video link (YouTube, Vimeo or .mp4) — the "Watch Video" button appears once this is set', 'url'],
  ['social_facebook', 'Facebook page link', 'url'], ['social_instagram', 'Instagram link', 'url'], ['social_x', 'X (Twitter) link', 'url'],
  ['social_youtube', 'YouTube channel link', 'url'], ['social_whatsapp', 'WhatsApp link (e.g. https://wa.me/233240000000)', 'url'],
];

export const SETTINGS_FIELDS = [
  ['school_name', 'School name'], ['motto', 'Motto'], ['head_teacher', 'Head teacher'], ['academic_year', 'Academic year'],
  ['current_term', 'Current term', 'select', TERMS], ['term_start', 'Term starts', 'date'], ['term_end', 'Term ends', 'date'],
  ['results_term', 'Results term shown on dashboards', 'select', TERMS], ['results_year', 'Results academic year'],
  ['school_start', 'School opens'], ['school_close', 'School closes'], ['school_phone', 'School phone'], ['school_email', 'School email', 'email'],
  ['school_address', 'School address'], ['parent_teacher_messaging', 'Parent–teacher messaging', 'select', ['on', 'off']], ['meal_feedback', 'Meal feedback from parents', 'select', ['on', 'off']],
];

export function KvEditor({ table, title, subtitle, icon, fields, onSaved }) {
  const toast = useToast();
  const { data, error } = useApi(`/admin/kv/${table}`);
  const [v, setV] = useState(null);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState({});
  useEffect(() => { if (data) setV(data); }, [data]);
  const change = (k) => (e) => { setV({ ...v, [k]: e.target.value }); setErrs(({ [k]: _drop, ...rest }) => rest); };
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} icon={icon} />
      <Card pad>
        <ErrorNote error={error} />
        {!v ? <Loading /> : (
          <form className="p-form" onSubmit={async (e) => {
            e.preventDefault(); setBusy(true);
            try { await api(`/admin/kv/${table}`, { method: 'PUT', body: v }); setErrs({}); toast('Saved.'); onSaved?.(); } catch (err) { setErrs(err.fields || {}); toast(err.message, 'error'); } finally { setBusy(false); }
          }}>
            <div className="p-form__grid">
              {fields.map(([k, label, type, options]) => (
                <label key={k} className={`p-field ${type === 'textarea' || type === 'url' ? 'is-full' : ''} ${errs[k] ? 'has-error' : ''}`}>
                  <span>{label}</span>
                  {type === 'textarea' ? <textarea rows={3} value={v[k] || ''} onChange={change(k)} />
                    : type === 'select' ? <select value={v[k] || ''} onChange={change(k)}>{options.map((o) => <option key={o}>{o}</option>)}</select>
                      : <input type={type || 'text'} value={v[k] || ''} onChange={change(k)} placeholder={type === 'url' ? 'https://…' : undefined} />}
                  {errs[k] && <small className="p-field__error">{errs[k]}</small>}
                </label>
              ))}
            </div>
            <div className="p-form__actions">
              {table === 'site_content' && <a className="p-btn p-btn--ghost" href="/" target="_blank" rel="noreferrer"><Globe size={16} /> View website</a>}
              <button className="p-btn p-btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        )}
      </Card>
    </>
  );
}
