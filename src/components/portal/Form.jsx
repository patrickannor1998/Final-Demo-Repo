import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { ErrorNote } from './ui';

// ---------- form fields ----------
/** Image picker: paste a link or upload PNG/JPG/WebP/GIF up to 3 MB (the server checks the same). */
function ImageInput({ value, onChange }) {
  const [tooBig, setTooBig] = useState(false);
  return (
    <div className="p-image-input">
      {value && <img src={value} alt="" />}
      <div>
        <input type="url" placeholder="Paste an image link…" value={value?.startsWith('data:') ? '' : value ?? ''} onChange={(e) => onChange(e.target.value)} />
        <label className="p-btn p-btn--ghost p-btn--sm">
          Upload image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setTooBig(f.size > 3e6);
              if (f.size > 3e6) return;
              const r = new FileReader();
              r.onload = () => onChange(r.result);
              r.readAsDataURL(f);
            }}
          />
        </label>
        {tooBig && <small className="p-field__error">Please choose an image smaller than 3 MB.</small>}
      </div>
    </div>
  );
}

export function Field({ field, value, onChange, lookups, values = {}, error }) {
  const { name, label, type = 'text', required, placeholder, help, min, max, step } = field;
  const opts = typeof field.options === 'function' ? field.options(lookups, values) : field.options;
  let input;
  if (type === 'textarea') {
    input = <textarea rows={field.rows || 4} value={value ?? ''} required={required} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
  } else if (type === 'select') {
    input = (
      <select value={value ?? ''} required={required} onChange={(e) => onChange(e.target.value)}>
        <option value="">{field.emptyLabel || `Select ${label.toLowerCase()}`}</option>
        {(opts || []).map((o) => {
          const v = typeof o === 'object' ? o.value : o;
          return <option key={v} value={v}>{typeof o === 'object' ? o.label : o}</option>;
        })}
      </select>
    );
  } else if (type === 'checks') {
    // several choices; the value is a comma-separated string
    const chosen = String(value ?? '').split(',').filter(Boolean);
    const toggle = (v, on) => onChange((on ? [...chosen, v] : chosen.filter((x) => x !== v)).join(','));
    input = (
      <div className="p-checks" role="group" aria-label={label}>
        {(opts || []).map((o) => (
          <label key={o.value} className="p-check">
            <input type="checkbox" checked={chosen.includes(o.value)} onChange={(e) => toggle(o.value, e.target.checked)} /> {o.label}
          </label>
        ))}
      </div>
    );
  } else if (type === 'checkbox') {
    return (
      <label className="p-check">
        <input type="checkbox" checked={!!Number(value)} onChange={(e) => onChange(e.target.checked ? 1 : 0)} /> {label}
      </label>
    );
  } else if (type === 'image') {
    input = <ImageInput value={value} onChange={onChange} />;
  } else {
    input = (
      <input
        type={type}
        value={value ?? ''}
        required={required}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        autoComplete={type === 'password' ? 'new-password' : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <label className={`p-field ${field.full || type === 'checks' ? 'is-full' : ''} ${error ? 'has-error' : ''}`}>
      <span>{label}{required && <em> *</em>}</span>
      {input}
      {error ? <small className="p-field__error" role="alert">{error}</small> : help && <small>{typeof help === 'function' ? help(values) : help}</small>}
    </label>
  );
}

export function FormModal({ title, fields, initial = {}, onSubmit, onClose, lookups, submitLabel = 'Save', wide, intro }) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const visible = fields.filter((f) => !f.hidden && f.form !== false && (!f.showIf || f.showIf(values)));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      // the server names the fields it rejected; show those messages beside the fields
      const shown = Object.fromEntries(Object.entries(err.fields || {}).filter(([k]) => visible.some((f) => f.name === k)));
      setFieldErrors(shown);
      setError(Object.keys(shown).length ? 'Please correct the highlighted fields.' : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={title} onClose={onClose} wide={wide ?? visible.length > 6}>
      <form className="p-form" onSubmit={submit}>
        {intro}
        <ErrorNote error={error} />
        <div className="p-form__grid">
          {visible.map((f) => (
            <Field
              key={f.name} field={f} lookups={lookups} values={values} value={values[f.name]} error={fieldErrors[f.name]}
              onChange={(v) => { setValues((s) => ({ ...s, [f.name]: v })); setFieldErrors(({ [f.name]: _gone, ...rest }) => rest); }}
            />
          ))}
        </div>
        <div className="p-form__actions">
          <button type="button" className="p-btn p-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="p-btn p-btn--primary" disabled={busy}>
            {busy && <Loader2 size={16} className="spin" />} {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
