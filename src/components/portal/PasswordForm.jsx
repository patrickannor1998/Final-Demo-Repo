import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { ErrorNote } from './ui';
import { usePortal } from '../../context/PortalContext';
import { passwordChecks, passwordProblem } from '../../lib/password';
import { api, session } from '../../services/api';

// ---------------- password ----------------
/** Change-password form: live rule checklist, and the fresh sign-in token is kept afterwards. */
export function PasswordForm({ onDone, onCancel, forced = false }) {
  const { me, refreshMe } = usePortal();
  const [v, setV] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const who = { username: me?.user.username, name: me?.user.name, email: me?.user.email };
  const checks = passwordChecks(v.next, who);
  const set = (k) => (e) => { setV((s) => ({ ...s, [k]: e.target.value })); setErrors(({ [k]: _x, ...rest }) => rest); };

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!v.current) local.current = 'Enter your current password.';
    const problem = passwordProblem(v.next, who);
    if (problem) local.next = problem;
    else if (v.next === v.current) local.next = 'Choose a password different from your current one.';
    if (v.confirm !== v.next) local.confirm = 'The new passwords do not match.';
    setErrors(local);
    setError('');
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const res = await api('/auth/password', { method: 'POST', body: v });
      session.replace(res.token); // other devices are signed out; this one continues
      await refreshMe();
      onDone?.();
    } catch (err) {
      setErrors({ ...err.fields, ...(err.fields?.password ? { next: err.fields.password } : {}) });
      setError(Object.keys(err.fields || {}).length ? '' : err.message);
    } finally {
      setBusy(false);
    }
  };
  const field = (k, label, autoComplete) => (
    <label className={`p-field is-full ${errors[k] ? 'has-error' : ''}`}>
      <span>{label} <em>*</em></span>
      <input type="password" value={v[k]} onChange={set(k)} autoComplete={autoComplete} required aria-invalid={!!errors[k]} />
      {errors[k] && <small className="p-field__error" role="alert">{errors[k]}</small>}
    </label>
  );
  return (
    <form className="p-form" onSubmit={submit} noValidate>
      <ErrorNote error={error} />
      <div className="p-form__grid">
        {field('current', forced ? 'Temporary password' : 'Current password', 'current-password')}
        {field('next', 'New password', 'new-password')}
        <ul className="pw-checks is-full" aria-label="Password rules">
          {checks.map((c) => <li key={c.label} className={c.ok ? 'is-ok' : ''}><CheckCircle2 size={14} /> {c.label}</li>)}
        </ul>
        {field('confirm', 'Confirm new password', 'new-password')}
      </div>
      <p className="muted p-note">Changing your password signs you out on every other device.</p>
      <div className="p-form__actions">
        {onCancel && <button type="button" className="p-btn p-btn--ghost" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="p-btn p-btn--primary" disabled={busy}>{busy && <Loader2 size={16} className="spin" />} Update password</button>
      </div>
    </form>
  );
}

export function PasswordModal({ onClose }) {
  const toast = useToast();
  return (
    <Modal title="Change password" onClose={onClose}>
      <PasswordForm onCancel={onClose} onDone={() => { toast('Your password has been changed.'); onClose(); }} />
    </Modal>
  );
}
