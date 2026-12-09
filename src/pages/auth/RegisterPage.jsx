// Parent self-registration with the one-time sign-up code issued by the school office.
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, AtSign, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Phone, User } from 'lucide-react';
import { Logo } from '../../components/website/ui';
import { ROLES } from '../../config/roles';
import { passwordChecks, passwordProblem } from '../../lib/password';
import { navigate } from '../../lib/router';
import { api, session } from '../../services/api';
import '../../styles/portal.css';

const EMPTY = { code: '', phone: '', username: '', email: '', password: '', confirm: '' };

/** Same checks as the server (server/authRoutes.js), so most mistakes are caught before sending. */
function validate(v) {
  const e = {};
  if (!/^[A-Z0-9]{4}-?[A-Z0-9]{4}$/i.test(v.code.trim())) e.code = 'Enter the 8-character code, e.g. K7QP-4XZM.';
  const d = v.phone.replace(/\D/g, '');
  if (d.length < 9 || d.length > 15) e.phone = 'Enter the phone number the school has for you.';
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(v.username.trim().toLowerCase())) e.username = 'Use 3–40 letters, numbers, dots, dashes or underscores.';
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Enter a valid email address, or leave it empty.';
  const pw = passwordProblem(v.password, { username: v.username, email: v.email });
  if (pw) e.password = pw;
  if (v.confirm !== v.password) e.confirm = 'The passwords do not match.';
  return e;
}

export default function RegisterPage() {
  const meta = ROLES.parent;
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    document.title = 'Create a parent account — McCarthy Hill School';
    return () => { document.title = 'McCarthy Hill School — Learn • Connect • Grow'; };
  }, []);

  const set = (k) => (e) => {
    const val = k === 'code' ? e.target.value.toUpperCase() : e.target.value;
    setV((s) => ({ ...s, [k]: val }));
    setErrors(({ [k]: _gone, ...rest }) => rest);
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(v);
    setErrors(found);
    setError('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const { token, user } = await api('/auth/register', {
        method: 'POST',
        body: { ...v, code: v.code.trim(), username: v.username.trim().toLowerCase(), email: v.email.trim() },
      });
      session.save(token, user.role, false);
      navigate('/portal', { replace: true });
    } catch (err) {
      setErrors(err.fields || {});
      setError(Object.keys(err.fields || {}).length ? 'Please correct the highlighted fields.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  const input = (k, label, Icon, { toggle, ...props } = {}) => (
    <label className={errors[k] ? 'has-error' : ''}>
      {label}
      <span className="login__input">
        <Icon size={18} />
        <input value={v[k]} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `err-${k}` : undefined} {...props} />
        {toggle}
      </span>
      {errors[k] && <small id={`err-${k}`} className="login__field-error">{errors[k]}</small>}
    </label>
  );
  const eye = (
    <button type="button" onClick={() => setShow((x) => !x)} aria-label={show ? 'Hide password' : 'Show password'}>
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );

  return (
    <div className={`login login--${meta.color}`}>
      <aside className="login__visual">
        <img src={meta.image} alt="" style={{ objectPosition: meta.position }} />
        <div className="login__overlay" />
        <div className="login__visual-content">
          <a href="/" className="login__brand" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
            <Logo size={50} />
            <span><strong>McCarthy Hill School</strong><small>Learn • Connect • Grow</small></span>
          </a>
          <div>
            <span className="login__role-badge"><meta.icon size={16} /> {meta.label}</span>
            <h1>Create your parent account</h1>
            <ul>
              <li><CheckCircle2 size={18} /> Use the sign-up code from the school office</li>
              <li><CheckCircle2 size={18} /> Confirm with the phone number the school has for you</li>
              <li><CheckCircle2 size={18} /> You will only ever see your own children</li>
            </ul>
          </div>
          <span />
        </div>
      </aside>

      <main className="login__panel">
        <a href="/login/parent" className="login-back" onClick={(e) => { e.preventDefault(); navigate('/login/parent'); }}><ArrowLeft size={16} /> Back to sign in</a>
        <div className="login__form-wrap">
          <span className="login__icon"><KeyRound size={30} /></span>
          <h2>Create your account</h2>
          <p className="login__sub">For parents and guardians of McCarthy Hill School pupils</p>
          <form onSubmit={submit} className="login__form" noValidate>
            {error && <div className="login__error" role="alert"><AlertCircle size={18} /> {error}</div>}
            {input('code', 'Sign-up code', KeyRound, { placeholder: 'K7QP-4XZM', autoComplete: 'one-time-code', autoFocus: true, maxLength: 9, spellCheck: false })}
            {input('phone', 'Your phone number', Phone, { placeholder: '024 123 4567', autoComplete: 'tel', inputMode: 'tel' })}
            {input('username', 'Choose a username', User, { placeholder: 'e.g. ama.asare', autoComplete: 'username', autoCapitalize: 'none', spellCheck: false })}
            {input('email', 'Email (optional)', AtSign, { type: 'email', placeholder: 'you@example.com', autoComplete: 'email' })}
            {input('password', 'Choose a password', Lock, { type: show ? 'text' : 'password', autoComplete: 'new-password', toggle: eye })}
            <ul className="pw-checks" aria-label="Password rules">
              {passwordChecks(v.password, { username: v.username, email: v.email }).map((c) => (
                <li key={c.label} className={c.ok ? 'is-ok' : ''}><CheckCircle2 size={14} /> {c.label}</li>
              ))}
            </ul>
            {input('confirm', 'Confirm password', Lock, { type: show ? 'text' : 'password', autoComplete: 'new-password' })}
            <button className="login__submit" disabled={busy}>
              {busy ? <Loader2 size={18} className="spin" /> : null} Create account <ArrowRight size={18} />
            </button>
            <p className="login__register">No code yet? Ask the school office: they will check your details and give you one.</p>
          </form>
        </div>
        <p className="login__foot">Protected area · Your activity is private to your account.</p>
      </main>
    </div>
  );
}
