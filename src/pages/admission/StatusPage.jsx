import { useMemo, useState } from 'react';
import { AlertCircle, CalendarDays, Check, CheckCircle2, Loader2, Mail, Phone, Search, XCircle } from 'lucide-react';
import { telHref } from '../../lib/format';
import { navigate } from '../../lib/router';
import { post } from './ApplyPage';
import { fmtDate, LAST_REF_KEY } from './helpers';
import { useSite } from '../../services/site';
import '../../styles/admission.css';

// ======================================================================
//   Status checker
// ======================================================================
const TRACK = ['Submitted', 'Under review', 'Assessment', 'Decision', 'Enrolled'];

const STAGE = { Pending: 0, 'Under Review': 1, 'Assessment Scheduled': 2, Approved: 3, Waitlisted: 3, Rejected: 3, Enrolled: 4 };

const TONE = { Pending: 'blue', 'Under Review': 'blue', 'Assessment Scheduled': 'purple', Approved: 'green', Waitlisted: 'amber', Rejected: 'red', Enrolled: 'green' };

const LABEL = { Pending: 'Received', 'Under Review': 'Under review', 'Assessment Scheduled': 'Assessment scheduled', Approved: 'Place offered', Waitlisted: 'On the waiting list', Rejected: 'Not successful', Enrolled: 'Enrolled' };

export function StatusPage() {
  const initialRef = useMemo(() => new URLSearchParams(window.location.search).get('ref') || localStorage.getItem(LAST_REF_KEY) || '', []);
  const [reference, setReference] = useState(initialRef);
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [app, setApp] = useState(null);

  const check = async (e) => {
    e.preventDefault();
    if (!reference.trim() || !contact.trim()) { setError('Enter your reference number and the phone number or email used on the application.'); return; }
    setBusy(true);
    setError('');
    try {
      setApp(await post('admissions/status', { reference: reference.trim(), contact: contact.trim() }));
    } catch (err) {
      setApp(null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="adm-hero adm-hero--status">
        <div className="adm-wrap adm-hero__inner">
          <div>
            <span className="adm-chip"><Search size={14} /> Application tracker</span>
            <h1>Check your application status</h1>
            <p>Enter the reference number you received after applying and the phone number or email address you used.</p>
          </div>
        </div>
      </section>
      <main className="adm-wrap adm-status">
        <form className="adm-status__form" onSubmit={check} noValidate>
          <label className="adm-field">
            <span>Reference number</span>
            <input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="ADM-2026-XXXXXX" autoComplete="off" spellCheck="false" />
          </label>
          <label className="adm-field">
            <span>Phone number or email</span>
            <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="024 123 4567 or you@example.com" autoComplete="tel" />
          </label>
          <button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : <Search size={16} />} Check status</button>
          {error && <p className="adm-alert" role="alert"><AlertCircle size={18} /> {error}</p>}
        </form>

        {app && <StatusResult app={app} />}
        {!app && (
          <p className="adm-status__hint">
            Lost your reference number? Call the admissions office with your child’s name and your phone number. Not applied yet? <button className="adm-link" onClick={() => navigate('/admission')}>Start an application</button>
          </p>
        )}
      </main>
    </>
  );
}

function StatusResult({ app }) {
  const { school } = useSite();
  const stage = STAGE[app.status] ?? 0;
  const tone = TONE[app.status] || 'blue';
  const final = ['Approved', 'Waitlisted', 'Rejected', 'Enrolled'].includes(app.status);
  return (
    <section className="adm-result" aria-live="polite">
      <header className={`adm-result__head tone-${tone}`}>
        <div>
          <small>{app.reference}</small>
          <h2>{app.child_name}</h2>
          <p>{app.class_name} · {app.academic_year} · submitted {fmtDate(app.created_at)}</p>
        </div>
        <span className={`adm-pill tone-${tone}`}>{LABEL[app.status] || app.status}</span>
      </header>

      <ol className="adm-track">
        {TRACK.map((t, i) => {
          const label = i === 3 && final && app.status !== 'Enrolled' ? LABEL[app.status] : t;
          const state = i < stage ? 'done' : i === stage ? 'current' : 'todo';
          return (
            <li key={t} className={`is-${state} ${i === stage ? `tone-${tone}` : ''}`}>
              <span className="adm-track__dot">{state === 'done' ? <Check size={14} /> : i === stage && app.status === 'Rejected' ? <XCircle size={14} /> : i + 1}</span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="adm-result__body">
        <div className={`adm-result__now tone-${tone}`}>
          <strong>{LABEL[app.status] || app.status}</strong>
          <p>{app.status_text}</p>
          {app.status === 'Assessment Scheduled' && app.assessment_date && (
            <p className="adm-result__date"><CalendarDays size={16} /> Assessment on <strong>{fmtDate(app.assessment_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong></p>
          )}
          {app.message && <blockquote><small>Message from the admissions office</small>{app.message}</blockquote>}
          <small className="adm-small">Last updated {fmtDate(app.updated_at, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>
        </div>
        <div className="adm-result__cols">
          <div>
            <h3>History</h3>
            <ol className="adm-timeline">
              {[...app.history].reverse().map((h, i) => (
                <li key={i}>
                  <strong>{LABEL[h.status] || h.status}</strong>
                  {h.message && <span>{h.message}</span>}
                  <small>{fmtDate(h.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3>Documents received</h3>
            <ul className="adm-review__docs">
              {app.documents.length ? app.documents.map((d) => (
                <li key={d.label} className="is-ok"><CheckCircle2 size={16} /> <span>{d.label}</span> <small>{d.file_name}</small></li>
              )) : <li><span>Documents were handed in at the school office.</span></li>}
            </ul>
            <p className="adm-small adm-contact">
              Questions about this application? Quote your reference number.<br />
              <a href={telHref(school.phone)}><Phone size={14} /> {school.phone}</a> <a href={`mailto:${school.email}`}><Mail size={14} /> {school.email}</a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
