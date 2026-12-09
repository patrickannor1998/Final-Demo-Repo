import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, User } from 'lucide-react';
import { Logo } from '../../components/website/ui';
import { DEMO_LOGINS, ROLES } from '../../config/roles';
import { telHref } from '../../lib/format';
import { navigate } from '../../lib/router';
import { api, session } from '../../services/api';
import { useSite } from '../../services/site';
import '../../styles/portal.css';

export default function LoginPage({ role }) {
  const meta = ROLES[role] || ROLES.parent;
  const { school } = useSite();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    // why the last session ended (expired, password reset, account disabled…)
    const reason = sessionStorage.getItem('schooltrack_signout_reason');
    sessionStorage.removeItem('schooltrack_signout_reason');
    setError(reason || '');
    setPassword('');
    document.title = `${meta.label} — McCarthy Hill School`;
    return () => { document.title = 'McCarthy Hill School — Learn • Connect • Grow'; };
  }, [role, meta.label]);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter your username and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { token, user } = await api('/auth/login', { method: 'POST', body: { username: username.trim(), password, role, remember } });
      session.save(token, user.role, remember);
      navigate('/portal', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`login login--${meta.color}`}>
      <aside className="login__visual">
        <img src={meta.image} alt="" style={{ objectPosition: meta.position }} />
        <div className="login__overlay" />
        <div className="login__bokeh"><span /><span /><span /></div>
        <div className="login__visual-content">
          <a href="/" className="login__brand" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
            <Logo size={50} />
            <span><strong>McCarthy Hill School</strong><small>Learn • Connect • Grow</small></span>
          </a>
          <div>
            <span className="login__role-badge"><meta.icon size={16} /> {meta.label}</span>
            <h1>{meta.headline}</h1>
            <ul>
              {meta.features.map((f) => <li key={f}><CheckCircle2 size={18} /> {f}</li>)}
            </ul>
          </div>
          <nav className="login__switch" aria-label="Other portals">
            <span>Other portals:</span>
            {Object.entries(ROLES).filter(([k]) => k !== role).map(([k, r]) => (
              <a key={k} href={`/login/${k}`} onClick={(e) => { e.preventDefault(); navigate(`/login/${k}`); }}>{r.short}</a>
            ))}
          </nav>
        </div>
      </aside>

      <main className="login__panel">
        <a href="/" className="login-back" onClick={(e) => { e.preventDefault(); navigate('/'); }}><ArrowLeft size={16} /> Back to website</a>
        <div className="login__form-wrap">
          <span className="login__icon"><meta.icon size={30} /></span>
          <h2>Welcome back</h2>
          <p className="login__sub">Sign in to the <strong>{meta.label}</strong></p>

          {forgot ? (
            <div className="login__forgot">
              <KeyRound size={28} />
              <p>
                For your security, passwords are reset by the school office. Please contact the administrator on{' '}
                <a href={telHref(school.phone)}><strong>{school.phone}</strong></a> or <a href={`mailto:${school.email}`}><strong>{school.email}</strong></a>.
                You will be given a temporary password and asked to choose your own when you sign in.
              </p>
              <button className="p-btn p-btn--ghost" onClick={() => setForgot(false)}><ArrowLeft size={16} /> Back to sign in</button>
            </div>
          ) : (
            <form onSubmit={submit} className="login__form" noValidate>
              {error && <div className="login__error" role="alert"><AlertCircle size={18} /> {error}</div>}
              <label>
                {meta.idLabel}
                <span className="login__input">
                  <User size={18} />
                  <input value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" autoFocus placeholder={meta.idLabel} />
                </span>
              </label>
              <label>
                Password
                <span className="login__input">
                  <Lock size={18} />
                  <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter your password" />
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
              <div className="login__row">
                <label className="login__check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in</label>
                <button type="button" className="login__link" onClick={() => setForgot(true)}>Forgot password?</button>
              </div>
              <button className="login__submit" disabled={busy}>
                {busy ? <Loader2 size={18} className="spin" /> : null} Sign in <ArrowRight size={18} />
              </button>
              {role === 'parent' && (
                <p className="login__register">
                  New parent? <a href="/register" onClick={(e) => { e.preventDefault(); navigate('/register'); }}>Create your account</a> with the sign-up code from the school office.
                </p>
              )}
              {import.meta.env.DEV && DEMO_LOGINS[role] && (
                <button type="button" className="login__demo" onClick={() => { setUsername(DEMO_LOGINS[role][0]); setPassword(DEMO_LOGINS[role][1]); }}>
                  Fill in the demo {meta.short.toLowerCase()} account
                </button>
              )}
            </form>
          )}
        </div>
        <p className="login__foot">Protected area · Your activity is private to your account.</p>
      </main>
    </div>
  );
}
