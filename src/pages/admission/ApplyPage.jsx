import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Baby, BookOpen, CalendarDays, Check, CheckCircle2, ClipboardCheck, Clock, Copy, FileText, GraduationCap, Loader2, Pencil, Printer, Search, ShieldCheck, Trash2, Upload, UserRound, Users, XCircle } from 'lucide-react';
import { navigate } from '../../lib/router';
import { ageOn, digits, DRAFT_KEY, fmtDate, fmtSize, LAST_REF_KEY } from './helpers';
import '../../styles/admission.css';

export async function post(path, body) {
  const res = await fetch(`/api/public/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 413 ? 'Your documents are too large to send. Please use smaller files.' : data.error || 'Sorry, we could not reach the school right now. Please try again.');
  return data;
}

// ======================================================================
//   Application form
// ======================================================================
const STEPS = [
  { id: 'child', label: 'Child', icon: Baby },
  { id: 'parent', label: 'Parent / guardian', icon: Users },
  { id: 'class', label: 'Class', icon: GraduationCap },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'review', label: 'Review & submit', icon: ClipboardCheck },
];

const EMPTY = {
  surname: '', first_name: '', other_names: '', dob: '', gender: '', nationality: 'Ghanaian', previous_school: '', previous_class: '', medical_notes: '',
  parent_name: '', relationship: '', phone: '', alt_phone: '', email: '', occupation: '', address: '', class_id: '',
};

function useOptions() {
  const [opts, setOpts] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/public/admissions/options').then((r) => (r.ok ? r.json() : Promise.reject())).then(setOpts)
      .catch(() => setError('The admission form could not be loaded. Please check your connection and refresh the page.'));
  }, []);
  return { opts, error };
}

function validate(step, f, docs, opts) {
  const e = {};
  if (step === 'child') {
    if (!f.surname.trim()) e.surname = 'Enter the child’s surname.';
    if (!f.first_name.trim()) e.first_name = 'Enter the child’s first name.';
    const age = ageOn(f.dob);
    if (!f.dob) e.dob = 'Enter the date of birth.';
    else if (age == null || age < 2 || age > 18) e.dob = 'Children must be between 2 and 18 years old.';
    if (!f.gender) e.gender = 'Choose the child’s gender.';
  }
  if (step === 'parent') {
    if (!f.parent_name.trim()) e.parent_name = 'Enter your full name.';
    if (!f.relationship) e.relationship = 'Choose your relationship to the child.';
    if (digits(f.phone).length < 9 || digits(f.phone).length > 15) e.phone = 'Enter a valid phone number, e.g. 024 123 4567.';
    if (f.alt_phone && (digits(f.alt_phone).length < 9 || digits(f.alt_phone).length > 15)) e.alt_phone = 'Enter a valid phone number or leave this empty.';
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Enter a valid email address or leave this empty.';
    if (!f.address.trim()) e.address = 'Enter your home address.';
  }
  if (step === 'class' && !f.class_id) e.class_id = 'Choose the class you are applying for.';
  if (step === 'documents') {
    for (const d of opts?.documents || []) if (d.required && !docs[d.kind]) e[d.kind] = `Upload the ${d.label.toLowerCase()}.`;
  }
  return e;
}

export function ApplyPage() {
  const { opts, error: loadError } = useOptions();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      return saved ? { ...EMPTY, ...saved } : EMPTY;
    } catch { return EMPTY; }
  });
  const [docs, setDocs] = useState({}); // kind -> { name, size, type, data, preview }
  const [errors, setErrors] = useState({});
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [done, setDone] = useState(null);
  const topRef = useRef(null);

  // pre-select the programme when coming from a "Apply" button on the website
  const programme = useMemo(() => new URLSearchParams(window.location.search).get('programme') || '', []);

  useEffect(() => { // save typed answers (not documents) so a refresh does not lose them
    if (!done) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form, done]);

  const set = (k) => (e) => {
    const v = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };
  const goTo = (i) => {
    setStep(i);
    setSubmitError('');
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const next = () => {
    const e = validate(STEPS[step].id, form, docs, opts);
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => document.querySelector('.adm-field.has-error input, .adm-field.has-error select, .adm-choice.has-error, .doc-slot.has-error')?.focus?.());
      return;
    }
    goTo(step + 1);
  };

  const submit = async () => {
    // re-check every step in case the parent jumped around
    for (let i = 0; i < STEPS.length - 1; i++) {
      const e = validate(STEPS[i].id, form, docs, opts);
      if (Object.keys(e).length) { setErrors(e); goTo(i); return; }
    }
    if (!consent) { setSubmitError('Please tick the declaration to confirm the information is correct.'); return; }
    setBusy(true);
    setSubmitError('');
    try {
      const child_name = [form.first_name, form.other_names, form.surname].map((s) => s.trim()).filter(Boolean).join(' ');
      const { surname, first_name, other_names, ...rest } = form;
      const res = await post('admissions', {
        ...rest, child_name, consent: true, website: hp,
        documents: Object.entries(docs).map(([kind, d]) => ({ kind, name: d.name, data: d.data })),
      });
      sessionStorage.removeItem(DRAFT_KEY);
      localStorage.setItem(LAST_REF_KEY, res.reference);
      setDone({ ...res, parent_name: form.parent_name, phone: form.phone });
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) return <Success result={done} />;

  const cls = opts?.classes.find((c) => String(c.id) === String(form.class_id));
  return (
    <>
      <section className="adm-hero">
        <div className="adm-wrap adm-hero__inner">
          <div>
            <span className="adm-chip"><CalendarDays size={14} /> Admissions {opts?.year || ''} now open</span>
            <h1>Apply for admission</h1>
            <p>Complete the form in about 10 minutes. You will receive a reference number to track your application online.</p>
          </div>
          <ul className="adm-hero__facts">
            <li><BookOpen size={18} /><span><strong>KG 1 – JHS 3</strong><small>Classes open</small></span></li>
            <li><Clock size={18} /><span><strong>5 working days</strong><small>Typical review time</small></span></li>
            <li><ShieldCheck size={18} /><span><strong>Secure</strong><small>Documents seen by the office only</small></span></li>
          </ul>
        </div>
      </section>

      <main className="adm-wrap adm-main" ref={topRef}>
        <div className="adm-form-card">
          <ol className="adm-steps" aria-label="Application steps">
            {STEPS.map((s, i) => (
              <li key={s.id} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
                <button type="button" onClick={() => i < step && goTo(i)} disabled={i > step}>
                  <span className="adm-steps__dot">{i < step ? <Check size={15} /> : i + 1}</span>
                  <span className="adm-steps__label">{s.label}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="adm-progress" aria-hidden="true"><span style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} /></div>

          {loadError && <p className="adm-alert" role="alert"><AlertCircle size={18} /> {loadError}</p>}
          {!opts && !loadError && <p className="adm-loading"><Loader2 className="spin" size={20} /> Loading the form…</p>}

          {opts && (
            <form className="adm-form" onSubmit={(e) => { e.preventDefault(); step === STEPS.length - 1 ? submit() : next(); }} noValidate>
              <div className="adm-form__head">
                <span className="adm-form__icon">{(() => { const I = STEPS[step].icon; return <I size={22} />; })()}</span>
                <div>
                  <small>Step {step + 1} of {STEPS.length}</small>
                  <h2>{['Child’s information', 'Parent or guardian', 'Choose the class', 'Upload documents', 'Review and submit'][step]}</h2>
                </div>
              </div>

              {step === 0 && <ChildStep form={form} set={set} errors={errors} />}
              {step === 1 && <ParentStep form={form} set={set} errors={errors} />}
              {step === 2 && <ClassStep form={form} set={set} errors={errors} opts={opts} programme={programme} />}
              {step === 3 && <DocumentsStep docs={docs} setDocs={setDocs} errors={errors} setErrors={setErrors} opts={opts} />}
              {step === 4 && <ReviewStep form={form} docs={docs} cls={cls} opts={opts} goTo={goTo} consent={consent} setConsent={setConsent} />}

              {/* hidden from people; bots that fill every field are refused by the server */}
              <input className="adm-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={hp} onChange={(e) => setHp(e.target.value)} />

              {submitError && <p className="adm-alert" role="alert"><AlertCircle size={18} /> {submitError}</p>}
              <div className="adm-actions">
                {step > 0 ? <button type="button" className="adm-btn adm-btn--ghost" onClick={() => goTo(step - 1)} disabled={busy}><ArrowLeft size={16} /> Back</button> : <span />}
                {step < STEPS.length - 1
                  ? <button type="submit" className="adm-btn adm-btn--primary">Continue <ArrowRight size={16} /></button>
                  : <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? <><Loader2 className="spin" size={16} /> Submitting…</> : <>Submit application <Check size={16} /></>}</button>}
              </div>
            </form>
          )}
        </div>

        <aside className="adm-side">
          <div className="adm-side__card">
            <h3><FileText size={18} /> Documents you will need</h3>
            <ul className="adm-checklist">
              {(opts?.documents || []).map((d) => (
                <li key={d.kind}><CheckCircle2 size={16} /> <span>{d.label} {d.required ? <em>Required</em> : <i>If available</i>}</span></li>
              ))}
            </ul>
            <p className="adm-small">PDF, JPG, PNG or WEBP, up to {opts?.maxFileMb || 2} MB each. Clear phone photos are fine.</p>
          </div>
          <div className="adm-side__card">
            <h3><Clock size={18} /> What happens next</h3>
            <ol className="adm-next">
              <li><strong>Reference number</strong><span>Shown as soon as you submit. Keep it safe.</span></li>
              <li><strong>Review</strong><span>The admissions office checks your details and documents.</span></li>
              <li><strong>Assessment</strong><span>Your child may be invited for a short entrance assessment.</span></li>
              <li><strong>Decision</strong><span>Check your status online at any time.</span></li>
            </ol>
          </div>
          <button className="adm-side__status" onClick={() => navigate('/admission/status')}>
            <Search size={18} /> <span><strong>Already applied?</strong><small>Check your application status</small></span> <ArrowRight size={16} />
          </button>
        </aside>
      </main>
    </>
  );
}

function Field({ label, name, errors, required, hint, children, full }) {
  const err = errors?.[name];
  return (
    <label className={`adm-field ${err ? 'has-error' : ''} ${full ? 'is-full' : ''}`}>
      <span>{label}{required && <em aria-hidden="true"> *</em>}</span>
      {children}
      {err ? <small className="adm-field__err" role="alert"><AlertCircle size={13} /> {err}</small> : hint && <small>{hint}</small>}
    </label>
  );
}

const inputProps = (form, set, name, errors, extra = {}) => ({ value: form[name], onChange: set(name), 'aria-invalid': !!errors[name], name, ...extra });

function ChildStep({ form, set, errors }) {
  const age = ageOn(form.dob);
  return (
    <div className="adm-grid">
      <Field label="Surname" name="surname" errors={errors} required><input {...inputProps(form, set, 'surname', errors, { autoComplete: 'off', placeholder: 'e.g. Asare' })} /></Field>
      <Field label="First name" name="first_name" errors={errors} required><input {...inputProps(form, set, 'first_name', errors, { autoComplete: 'off', placeholder: 'e.g. Kwabena' })} /></Field>
      <Field label="Other names" name="other_names" errors={errors} hint="Optional"><input {...inputProps(form, set, 'other_names', errors, { autoComplete: 'off' })} /></Field>
      <Field label="Date of birth" name="dob" errors={errors} required hint={age != null && age >= 0 ? `${age} year${age === 1 ? '' : 's'} old today` : undefined}>
        <input type="date" max={new Date().toISOString().slice(0, 10)} {...inputProps(form, set, 'dob', errors)} />
      </Field>
      <div className={`adm-field ${errors.gender ? 'has-error' : ''}`} role="radiogroup" aria-label="Gender">
        <span>Gender<em aria-hidden="true"> *</em></span>
        <div className={`adm-choice ${errors.gender ? 'has-error' : ''}`} tabIndex={-1}>
          {['Female', 'Male'].map((g) => (
            <label key={g} className={form.gender === g ? 'is-on' : ''}>
              <input type="radio" name="gender" value={g} checked={form.gender === g} onChange={set('gender')} /> {g}
            </label>
          ))}
        </div>
        {errors.gender && <small className="adm-field__err" role="alert"><AlertCircle size={13} /> {errors.gender}</small>}
      </div>
      <Field label="Nationality" name="nationality" errors={errors}><input {...inputProps(form, set, 'nationality', errors)} /></Field>
      <Field label="Previous school" name="previous_school" errors={errors} hint="Leave empty if this is the child’s first school"><input {...inputProps(form, set, 'previous_school', errors)} /></Field>
      <Field label="Class at previous school" name="previous_class" errors={errors} hint="Optional"><input {...inputProps(form, set, 'previous_class', errors, { placeholder: 'e.g. Basic 2' })} /></Field>
      <Field label="Medical conditions, allergies or special needs" name="medical_notes" errors={errors} full hint="Optional — helps us care for your child">
        <textarea rows={3} {...inputProps(form, set, 'medical_notes', errors, { maxLength: 600 })} />
      </Field>
    </div>
  );
}

function ParentStep({ form, set, errors }) {
  return (
    <div className="adm-grid">
      <Field label="Full name" name="parent_name" errors={errors} required><input {...inputProps(form, set, 'parent_name', errors, { autoComplete: 'name', placeholder: 'e.g. Ama Asare' })} /></Field>
      <Field label="Relationship to the child" name="relationship" errors={errors} required>
        <select {...inputProps(form, set, 'relationship', errors)}>
          <option value="">Choose…</option>
          {['Mother', 'Father', 'Guardian', 'Grandparent', 'Other relative'].map((r) => <option key={r}>{r}</option>)}
        </select>
      </Field>
      <Field label="Phone number" name="phone" errors={errors} required hint="We will use this to contact you and to check your status">
        <input type="tel" {...inputProps(form, set, 'phone', errors, { autoComplete: 'tel', placeholder: '024 123 4567' })} />
      </Field>
      <Field label="Alternative phone" name="alt_phone" errors={errors} hint="Optional"><input type="tel" {...inputProps(form, set, 'alt_phone', errors)} /></Field>
      <Field label="Email address" name="email" errors={errors} hint="Optional, but recommended"><input type="email" {...inputProps(form, set, 'email', errors, { autoComplete: 'email', placeholder: 'you@example.com' })} /></Field>
      <Field label="Occupation" name="occupation" errors={errors} hint="Optional"><input {...inputProps(form, set, 'occupation', errors)} /></Field>
      <Field label="Home address" name="address" errors={errors} required full hint="House number, area and town, or GhanaPost digital address">
        <input {...inputProps(form, set, 'address', errors, { autoComplete: 'street-address', placeholder: 'e.g. 12 Palm Street, East Legon, Accra (GA-123-4567)' })} />
      </Field>
    </div>
  );
}

function ClassStep({ form, set, errors, opts, programme }) {
  const age = ageOn(form.dob);
  const groups = useMemo(() => {
    const g = {};
    for (const c of opts.classes) (g[c.programme || 'Classes'] ||= []).push(c);
    return Object.entries(g);
  }, [opts]);
  const chosen = opts.classes.find((c) => String(c.id) === String(form.class_id));
  const suggested = age != null ? opts.classes.reduce((best, c) => (Math.abs(c.age - age) < Math.abs((best?.age ?? 99) - age) ? c : best), null) : null;
  return (
    <div className="adm-classes">
      <p className="adm-lead">
        Applying for the <strong>{opts.year}</strong> academic year.
        {suggested && <> Based on the date of birth, children of {age} usually join <strong>{suggested.name}</strong>.</>}
      </p>
      {errors.class_id && <p className="adm-alert" role="alert"><AlertCircle size={18} /> {errors.class_id}</p>}
      {groups.map(([name, classes]) => (
        <fieldset key={name} className={`adm-class-group ${programme && name === programme ? 'is-highlight' : ''}`}>
          <legend>{name}</legend>
          <div className="adm-class-grid">
            {classes.map((c) => (
              <label key={c.id} className={`adm-class ${String(form.class_id) === String(c.id) ? 'is-on' : ''}`}>
                <input type="radio" name="class_id" value={c.id} checked={String(form.class_id) === String(c.id)} onChange={() => set('class_id')(String(c.id))} />
                <strong>{c.name}</strong>
                <small>Age {c.age}+{suggested?.id === c.id ? ' · suggested' : ''}</small>
                <span className="adm-class__tick"><Check size={14} /></span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {chosen && age != null && Math.abs(chosen.age - age) > 1 && (
        <p className="adm-note"><AlertCircle size={16} /> {chosen.name} is usually for children aged about {chosen.age}. You can still apply; the school will advise on placement after the assessment.</p>
      )}
    </div>
  );
}

/** Large phone photos are scaled down in the browser so uploads stay small. */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This image could not be opened. Please choose another file.')); };
    img.src = url;
  });
}

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(new Error('This file could not be read.'));
  r.readAsDataURL(file);
});

const dataUrlBytes = (u) => Math.floor(((u.length - u.indexOf(',') - 1) * 3) / 4);

function DocumentsStep({ docs, setDocs, errors, setErrors, opts }) {
  const max = opts.maxFileMb * 1024 * 1024;
  const [busy, setBusy] = useState(null);
  const [localErr, setLocalErr] = useState({});

  const pick = async (kind, file) => {
    if (!file) return;
    setLocalErr((e) => ({ ...e, [kind]: undefined }));
    setErrors((e) => ({ ...e, [kind]: undefined }));
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImg = /^image\/(jpeg|png|webp)$/.test(file.type);
    if (!isPdf && !isImg) { setLocalErr((e) => ({ ...e, [kind]: 'Choose a PDF, JPG, PNG or WEBP file.' })); return; }
    setBusy(kind);
    try {
      let data;
      let name = file.name;
      if (isImg && (file.size > 1.2 * 1024 * 1024)) {
        data = await compressImage(file);
        name = name.replace(/\.\w+$/, '') + '.jpg';
      } else {
        data = await readAsDataUrl(file);
      }
      const size = dataUrlBytes(data);
      if (size > max) throw new Error(isPdf ? `This PDF is ${fmtSize(size)}. Please use a file under ${opts.maxFileMb} MB (scan at a lower resolution, or upload a photo instead).` : `This image is still larger than ${opts.maxFileMb} MB. Please choose a smaller photo.`);
      setDocs((d) => ({ ...d, [kind]: { name, size, type: isPdf ? 'pdf' : 'image', data } }));
    } catch (err) {
      setLocalErr((e) => ({ ...e, [kind]: err.message }));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="adm-docs">
      <p className="adm-lead">Upload a clear scan or photo of each document. Files are sent securely and only the admissions office can open them.</p>
      {opts.documents.map((d) => {
        const file = docs[d.kind];
        const err = localErr[d.kind] || errors[d.kind];
        return (
          <div key={d.kind} className={`doc-slot ${file ? 'has-file' : ''} ${err ? 'has-error' : ''}`} tabIndex={-1}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(d.kind, e.dataTransfer.files?.[0]); }}>
            <div className="doc-slot__thumb">
              {file?.type === 'image' ? <img src={file.data} alt="" /> : file ? <FileText size={26} /> : <Upload size={24} />}
            </div>
            <div className="doc-slot__body">
              <strong>{d.label} {d.required ? <em>Required</em> : <i>Optional</i>}</strong>
              {file ? <small><CheckCircle2 size={13} /> {file.name} · {fmtSize(file.size)}</small> : <small>Drag a file here or choose one · PDF or image, max {opts.maxFileMb} MB</small>}
              {err && <small className="adm-field__err" role="alert"><AlertCircle size={13} /> {err}</small>}
            </div>
            <div className="doc-slot__actions">
              {busy === d.kind ? <span className="adm-small"><Loader2 className="spin" size={16} /> Preparing…</span> : (
                <>
                  <label className="adm-btn adm-btn--soft adm-btn--sm">
                    <Upload size={15} /> {file ? 'Replace' : 'Choose file'}
                    <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only"
                      onChange={(e) => { pick(d.kind, e.target.files?.[0]); e.target.value = ''; }} aria-label={`Upload ${d.label}`} />
                  </label>
                  {file && <button type="button" className="adm-icon-btn" aria-label={`Remove ${d.label}`} onClick={() => setDocs(({ [d.kind]: _, ...rest }) => rest)}><Trash2 size={16} /></button>}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ReviewStep({ form, docs, cls, opts, goTo, consent, setConsent }) {
  const child = [form.first_name, form.other_names, form.surname].filter((s) => s.trim()).join(' ');
  const rows = (pairs) => pairs.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>);
  return (
    <div className="adm-review">
      <section>
        <header><h3><Baby size={17} /> Child</h3><button type="button" onClick={() => goTo(0)}><Pencil size={14} /> Edit</button></header>
        <dl>{rows([['Name', child], ['Date of birth', `${fmtDate(form.dob)} (${ageOn(form.dob)} years)`], ['Gender', form.gender], ['Nationality', form.nationality], ['Previous school', [form.previous_school, form.previous_class].filter(Boolean).join(' · ')], ['Medical / special needs', form.medical_notes]])}</dl>
      </section>
      <section>
        <header><h3><UserRound size={17} /> Parent / guardian</h3><button type="button" onClick={() => goTo(1)}><Pencil size={14} /> Edit</button></header>
        <dl>{rows([['Name', `${form.parent_name} (${form.relationship})`], ['Phone', [form.phone, form.alt_phone].filter(Boolean).join(' · ')], ['Email', form.email], ['Occupation', form.occupation], ['Address', form.address]])}</dl>
      </section>
      <section>
        <header><h3><GraduationCap size={17} /> Class</h3><button type="button" onClick={() => goTo(2)}><Pencil size={14} /> Edit</button></header>
        <dl>{rows([['Applying for', cls ? `${cls.name} · ${cls.programme}` : '—'], ['Academic year', opts.year]])}</dl>
      </section>
      <section>
        <header><h3><FileText size={17} /> Documents</h3><button type="button" onClick={() => goTo(3)}><Pencil size={14} /> Edit</button></header>
        <ul className="adm-review__docs">
          {opts.documents.map((d) => (
            <li key={d.kind} className={docs[d.kind] ? 'is-ok' : ''}>
              {docs[d.kind] ? <CheckCircle2 size={16} /> : <XCircle size={16} />} <span>{d.label}</span> <small>{docs[d.kind] ? docs[d.kind].name : 'Not provided'}</small>
            </li>
          ))}
        </ul>
      </section>
      <label className="adm-consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I confirm that the information and documents I have provided are true and correct, and I agree that the school may use them to process this application.</span>
      </label>
    </div>
  );
}

function Success({ result }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(result.reference); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };
  return (
    <main className="adm-wrap adm-success">
      <div className="adm-success__card">
        <span className="adm-success__icon"><CheckCircle2 size={40} /></span>
        <h1>Application submitted</h1>
        <p>Thank you, {result.parent_name.split(' ')[0]}. We have received the application for <strong>{result.child_name}</strong> ({result.class_name}, {result.academic_year}).</p>
        <div className="adm-ref">
          <small>Your application reference number</small>
          <strong>{result.reference}</strong>
          <div className="adm-ref__actions">
            <button className="adm-btn adm-btn--soft adm-btn--sm" onClick={copy}>{copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy</>}</button>
            <button className="adm-btn adm-btn--soft adm-btn--sm" onClick={() => window.print()}><Printer size={15} /> Print</button>
          </div>
        </div>
        <p className="adm-small">Write this number down or take a screenshot. To check your status you will need it together with the phone number or email on the application.</p>
        <ol className="adm-next adm-next--row">
          <li><strong>Submitted</strong><span>{fmtDate(result.created_at)}</span></li>
          <li><strong>Review</strong><span>Within about 5 working days</span></li>
          <li><strong>Assessment</strong><span>If required, we will contact you</span></li>
          <li><strong>Decision</strong><span>Shown on the status page</span></li>
        </ol>
        <div className="adm-success__actions">
          <button className="adm-btn adm-btn--primary" onClick={() => navigate(`/admission/status?ref=${encodeURIComponent(result.reference)}`)}><Search size={16} /> Check application status</button>
          <button className="adm-btn adm-btn--ghost" onClick={() => navigate('/')}>Back to the website</button>
        </div>
      </div>
    </main>
  );
}
