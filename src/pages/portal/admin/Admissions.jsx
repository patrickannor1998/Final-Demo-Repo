import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, FileText, GraduationCap, Mail, Paperclip, Phone, UserPlus } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { Modal } from '../../../components/portal/Modal';
import { useToast } from '../../../components/portal/Toast';
import { Avatar, ErrorNote, Loading, PageHeader, StatusBadge } from '../../../components/portal/ui';
import { opt, usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDate, fmtDateTime, telHref } from '../../../lib/format';
import { api, session } from '../../../services/api';

// ---------------- front office ----------------
// ---------------- admissions: pipeline, review and enrolment ----------------
const ADM_FLOW = ['Pending', 'Under Review', 'Assessment Scheduled', 'Approved', 'Waitlisted', 'Rejected', 'Enrolled'];

const ADM_DECISIONS = [
  ['Under Review', 'Under review', 'blue'], ['Assessment Scheduled', 'Schedule assessment', 'purple'], ['Approved', 'Approve', 'green'],
  ['Waitlisted', 'Waitlist', 'orange'], ['Rejected', 'Reject', 'red'],
];

const ADM_TEMPLATES = {
  'Under Review': 'Thank you for applying. We are reviewing your application and documents.',
  'Assessment Scheduled': 'Please bring your child for a short entrance assessment at 9:00 am. Bring a pencil and the original birth certificate.',
  Approved: 'We are pleased to offer your child a place. Please visit the school office within two weeks to complete enrolment and collect the fees schedule.',
  Waitlisted: 'The class is currently full. Your child has been placed on the waiting list and we will contact you if a place becomes available.',
  Rejected: 'Thank you for your interest. Unfortunately we are unable to offer a place at this time.',
};

const DOC_KIND_LABEL = { birth_certificate: 'Birth certificate', passport_photo: 'Passport photograph', school_report: 'Last school report', health_record: 'Immunisation / health card' };

/** Admin-only document download (the bearer token cannot go in a plain link). */
async function fetchDocument(admissionId, docId) {
  const r = await fetch(`/api/admissions/${admissionId}/documents/${docId}`, { headers: { Authorization: `Bearer ${session.token}` } });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'The document could not be opened.');
  return URL.createObjectURL(await r.blob());
}

const fmtBytes = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

const ageFrom = (dob) => (dob ? Math.floor((Date.now() - new Date(`${dob}T00:00:00`)) / (365.25 * 864e5)) : null);

export function AdmissionsPanel() {
  const { lookups } = usePortal();
  const { data: rows, reload: reloadCounts } = useApi('/r/admissions');
  const [tab, setTab] = useState('');
  const [review, setReview] = useState(null); // { id, reload }
  const counts = useMemo(() => Object.fromEntries(ADM_FLOW.map((s) => [s, (rows || []).filter((r) => r.status === s).length])), [rows]);
  const rowFilter = useMemo(() => (tab ? (r) => r.status === tab : null), [tab]);
  const className = (r) => lookups.classMap[r.class_id]?.name || r.programme || '—';
  return (
    <>
      <PageHeader title="Admissions" subtitle="Review online applications and documents, record decisions and enrol new pupils." icon={UserPlus} />
      <div className="adm-pipeline" role="tablist" aria-label="Filter applications by status">
        <button role="tab" aria-selected={!tab} className={!tab ? 'is-active' : ''} onClick={() => setTab('')}><strong>{rows?.length ?? '…'}</strong><span>All applications</span></button>
        {ADM_FLOW.map((s) => (
          <button key={s} role="tab" aria-selected={tab === s} className={`${tab === s ? 'is-active' : ''} st-${s.split(' ')[0].toLowerCase()}`} onClick={() => setTab(tab === s ? '' : s)}>
            <strong>{rows ? counts[s] : '…'}</strong><span>{s}</span>
          </button>
        ))}
      </div>
      <CrudPanel
        header={false} resource="admissions" createLabel="Application" emptyText={tab ? `No applications are “${tab}”.` : 'No applications yet.'}
        defaults={{ status: 'Pending', gender: 'Female', relationship: 'Mother' }}
        rowFilter={rowFilter} onView={(r, reload) => setReview({ id: r.id, reload })}
        onChanged={reloadCounts}
        editFields={[
          { name: 'child_name', label: 'Child’s full name', required: true },
          { name: 'dob', label: 'Date of birth', type: 'date' },
          { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male'] },
          { name: 'class_id', label: 'Class applied for', type: 'select', options: (l) => opt(l.classes) },
          { name: 'parent_name', label: 'Parent / guardian', required: true },
          { name: 'relationship', label: 'Relationship', type: 'select', options: ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other relative'] },
          { name: 'phone', label: 'Phone', required: true },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'address', label: 'Home address', full: true },
          { name: 'medical_notes', label: 'Medical notes / special needs', type: 'textarea', full: true },
        ]}
        fields={[
          { name: 'reference', label: 'Reference', short: 'Ref', form: false, display: (r) => <code className="ref-code">{r.reference}</code> },
          { name: 'child_name', label: 'Child’s full name', short: 'Child', required: true, display: (r) => <span className="cell-person"><Avatar name={r.child_name} size={32} color="teal" /><strong>{r.child_name}</strong></span> },
          { name: 'class_id', label: 'Class applied for', short: 'Class', type: 'select', required: true, options: (l) => opt(l.classes), display: className },
          { name: 'dob', label: 'Date of birth', type: 'date', table: false },
          { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male'], table: false },
          { name: 'parent_name', label: 'Parent / guardian', short: 'Parent', required: true },
          { name: 'relationship', label: 'Relationship', type: 'select', options: ['Mother', 'Father', 'Guardian', 'Grandparent', 'Other relative'], table: false },
          { name: 'phone', label: 'Phone', required: true },
          { name: 'email', label: 'Email', type: 'email', table: false },
          { name: 'address', label: 'Home address', table: false, full: true },
          { name: 'status', label: 'Status', form: false, display: (r) => <StatusBadge status={r.status} /> },
          { name: 'created_at', label: 'Received', form: false, display: (r) => fmtDate(r.created_at, { day: 'numeric', month: 'short', year: 'numeric' }) },
          { name: 'medical_notes', label: 'Medical notes / special needs', type: 'textarea', full: true, table: false },
          { name: 'notes', label: 'Office notes', type: 'textarea', full: true, table: false },
        ]}
      />
      {review && <AdmissionReview id={review.id} onClose={() => setReview(null)} onChanged={() => { review.reload(); reloadCounts(); }} />}
    </>
  );
}

function AdmissionReview({ id, onClose, onChanged }) {
  const { lookups, go, refreshLookups } = usePortal();
  const toast = useToast();
  const { data: a, error, setData } = useApi(`/admissions/${id}/full`);
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [enrolClass, setEnrolClass] = useState('');
  const [thumbs, setThumbs] = useState({});
  const [viewer, setViewer] = useState(null); // { doc, url }

  useEffect(() => {
    if (!a) return;
    setStatus((s) => s ?? (a.status === 'Pending' ? 'Under Review' : a.status));
    setDate((d) => d || a.assessment_date || '');
    setEnrolClass((c) => c || String(a.class_id || ''));
  }, [a]);
  // image previews for photos and scans
  useEffect(() => {
    if (!a) return undefined;
    let alive = true;
    const urls = [];
    a.documents.filter((d) => d.mime.startsWith('image/')).forEach((d) => {
      fetchDocument(a.id, d.id).then((u) => { urls.push(u); if (alive) setThumbs((t) => ({ ...t, [d.id]: u })); }).catch(() => {});
    });
    return () => { alive = false; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [a?.id, a?.documents.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => viewer && URL.revokeObjectURL(viewer.url), [viewer]);

  const open = async (d) => {
    try { setViewer({ doc: d, url: await fetchDocument(a.id, d.id) }); } catch (e) { toast(e.message, 'error'); }
  };
  const pick = (s) => {
    setStatus(s);
    setFormError('');
    if (!message || Object.values(ADM_TEMPLATES).includes(message)) setMessage(ADM_TEMPLATES[s] || '');
  };
  const saveDecision = async () => {
    setBusy(true);
    setFormError('');
    try {
      const next = await api(`/admissions/${a.id}/review`, { method: 'POST', body: { status, message, note, assessment_date: status === 'Assessment Scheduled' ? date : undefined } });
      setData(next);
      setNote('');
      setMessage('');
      toast(`Application ${status === 'Approved' ? 'approved' : status === 'Rejected' ? 'rejected' : `marked “${status}”`}.`);
      onChanged();
    } catch (e) { setFormError(e.message); } finally { setBusy(false); }
  };
  const enrol = async () => {
    setBusy(true);
    setFormError('');
    try {
      const res = await api(`/admissions/${a.id}/enrol`, { method: 'POST', body: { class_id: Number(enrolClass) } });
      setData(res.admission);
      toast(`${res.student.name} enrolled as ${res.student.student_no}${res.createdParent ? ' (new parent record created)' : ` and linked to ${res.parent.name}`}.`);
      refreshLookups?.();
      onChanged();
    } catch (e) { setFormError(e.message); } finally { setBusy(false); }
  };

  const photo = a?.documents.find((d) => d.kind === 'passport_photo');
  const age = ageFrom(a?.dob);
  const locked = a?.status === 'Enrolled';
  return (
    <Modal title="Review application" onClose={onClose} wide>
      {error && <ErrorNote error={error} />}
      {!a ? <Loading /> : (
        <div className="adm-review-modal">
          <header className="adm-rv-head">
            <Avatar name={a.child_name} src={photo ? thumbs[photo.id] : undefined} size={64} color="teal" />
            <div>
              <code className="ref-code">{a.reference}</code>
              <h2>{a.child_name}</h2>
              <p>{a.class_name || a.programme || 'Class not set'}{a.academic_year ? ` · ${a.academic_year}` : ''} · received {fmtDateTime(a.created_at)}</p>
            </div>
            <StatusBadge status={a.status} />
          </header>

          {viewer && (
            <section className="doc-viewer">
              <header>
                <button className="p-btn p-btn--ghost p-btn--sm" onClick={() => setViewer(null)}><ArrowLeft size={15} /> Back to application</button>
                <strong>{DOC_KIND_LABEL[viewer.doc.kind]} · {viewer.doc.file_name}</strong>
                <a className="p-btn p-btn--soft p-btn--sm" href={viewer.url} download={viewer.doc.file_name}><Download size={15} /> Download</a>
              </header>
              {viewer.doc.mime === 'application/pdf'
                ? <iframe title={viewer.doc.file_name} src={viewer.url} />
                : <img src={viewer.url} alt={DOC_KIND_LABEL[viewer.doc.kind]} />}
            </section>
          )}

          <div className={`adm-rv-grid ${viewer ? 'is-hidden' : ''}`}>
            <div className="adm-rv-main">
              <section className="adm-rv-card">
                <h3>Child</h3>
                <dl className="p-details">
                  <div><dt>Date of birth</dt><dd>{a.dob ? `${fmtDate(a.dob)} (${age} yrs)` : '—'}</dd></div>
                  <div><dt>Gender</dt><dd>{a.gender || '—'}</dd></div>
                  <div><dt>Nationality</dt><dd>{a.nationality || '—'}</dd></div>
                  <div><dt>Previous school</dt><dd>{[a.previous_school, a.previous_class].filter(Boolean).join(' · ') || '—'}</dd></div>
                  <div className="is-full"><dt>Medical notes / special needs</dt><dd>{a.medical_notes || 'None given'}</dd></div>
                </dl>
              </section>
              <section className="adm-rv-card">
                <h3>Parent / guardian</h3>
                <dl className="p-details">
                  <div><dt>Name</dt><dd>{a.parent_name}{a.relationship ? ` (${a.relationship})` : ''}</dd></div>
                  <div><dt>Occupation</dt><dd>{a.occupation || '—'}</dd></div>
                  <div><dt>Phone</dt><dd><a className="p-link" href={telHref(a.phone)}><Phone size={13} /> {a.phone}</a>{a.alt_phone ? ` · ${a.alt_phone}` : ''}</dd></div>
                  <div><dt>Email</dt><dd>{a.email ? <a className="p-link" href={`mailto:${a.email}`}><Mail size={13} /> {a.email}</a> : '—'}</dd></div>
                  <div className="is-full"><dt>Home address</dt><dd>{a.address || '—'}</dd></div>
                </dl>
              </section>
              <section className="adm-rv-card">
                <h3>Documents <small>{a.documents.length} uploaded</small></h3>
                {!a.documents.length ? <p className="muted">No documents were uploaded (office entry). Check the originals at the office.</p> : (
                  <div className="doc-grid">
                    {a.documents.map((d) => (
                      <button key={d.id} className="doc-tile" onClick={() => open(d)}>
                        <span className="doc-tile__preview">{thumbs[d.id] ? <img src={thumbs[d.id]} alt="" /> : <FileText size={28} />}</span>
                        <strong>{DOC_KIND_LABEL[d.kind] || d.kind}</strong>
                        <small>{d.mime === 'application/pdf' ? 'PDF' : 'Image'} · {fmtBytes(d.size)}</small>
                      </button>
                    ))}
                    {Object.keys(DOC_KIND_LABEL).filter((k) => !a.documents.some((d) => d.kind === k)).map((k) => (
                      <div key={k} className="doc-tile is-missing"><span className="doc-tile__preview"><Paperclip size={22} /></span><strong>{DOC_KIND_LABEL[k]}</strong><small>Not provided</small></div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <aside className="adm-rv-side">
              <section className="adm-rv-card adm-decision">
                <h3>Decision</h3>
                {locked ? (
                  <div className="enrolled-box">
                    <CheckCircle2 size={22} />
                    <div><strong>Enrolled{a.student ? ` as ${a.student.student_no}` : ''}</strong><small>The student record has been created.</small></div>
                    <button className="p-btn p-btn--soft p-btn--sm" onClick={() => { onClose(); go('students'); }}>Open students</button>
                  </div>
                ) : (
                  <>
                    <div className="decision-chips" role="radiogroup" aria-label="New status">
                      {ADM_DECISIONS.map(([s, label, c]) => (
                        <button key={s} role="radio" aria-checked={status === s} className={`chip-${c} ${status === s ? 'is-on' : ''}`} onClick={() => pick(s)}>{label}</button>
                      ))}
                    </div>
                    {status === 'Assessment Scheduled' && (
                      <label className="p-field"><span>Assessment date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
                    )}
                    <label className="p-field">
                      <span>Message to the parent</span>
                      <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Shown on the parent’s status page" />
                      <small>The parent sees this when they check their status.</small>
                    </label>
                    <label className="p-field">
                      <span>Internal note</span>
                      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only visible to school staff" />
                    </label>
                    {formError && <p className="p-error">{formError}</p>}
                    <button className={`p-btn p-btn--block ${status === 'Rejected' ? 'p-btn--danger' : 'p-btn--primary'}`} disabled={busy || !status} onClick={saveDecision}>
                      {status === 'Approved' ? 'Approve application' : status === 'Rejected' ? 'Reject application' : 'Save status'}
                    </button>
                    {a.status === 'Approved' && (
                      <div className="enrol-box">
                        <strong>Ready to enrol</strong>
                        <small>Creates the student record{a.documents.some((d) => d.kind === 'passport_photo') ? ' with the passport photo' : ''} and links or creates the parent.</small>
                        <select className="p-select" value={enrolClass} onChange={(e) => setEnrolClass(e.target.value)} aria-label="Class to enrol in">
                          {lookups.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <button className="p-btn p-btn--primary p-btn--block" disabled={busy} onClick={enrol}><GraduationCap size={16} /> Enrol as student</button>
                      </div>
                    )}
                  </>
                )}
              </section>
              <section className="adm-rv-card">
                <h3>History</h3>
                <ol className="adm-rv-history">
                  {[...a.history].reverse().map((h) => (
                    <li key={h.id}>
                      <div><StatusBadge status={h.status} /><small>{fmtDateTime(h.created_at)}{h.by_name ? ` · ${h.by_name}` : ''}</small></div>
                      {h.message && <p>{h.message}</p>}
                      {h.note && <p className="adm-rv-note">Note: {h.note}</p>}
                    </li>
                  ))}
                </ol>
              </section>
            </aside>
          </div>
        </div>
      )}
    </Modal>
  );
}
