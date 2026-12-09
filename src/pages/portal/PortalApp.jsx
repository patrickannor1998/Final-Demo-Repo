import { useCallback, useEffect, useMemo, useState } from 'react';
import { PasswordForm } from '../../components/portal/PasswordForm';
import { ToastProvider } from '../../components/portal/Toast';
import { Loading } from '../../components/portal/ui';
import { Logo } from '../../components/website/ui';
import { PortalContext } from '../../context/PortalContext';
import Shell from '../../layouts/PortalLayout';
import { navigate } from '../../lib/router';
import { adminSections } from './admin';
import { parentSections } from './parent';
import { studentSections } from './student';
import { teacherSections } from './teacher';
import { api, list, session } from '../../services/api';
import '../../styles/portal.css';

const SECTIONS = { parent: parentSections, student: studentSections, teacher: teacherSections, admin: adminSections };

/** Admin menu entries carry the permission area(s) they need; the server enforces the same areas. */
const allowed = (user, section) => {
  if (user.role !== 'admin' || !section.area) return true;
  const perms = user.permissions || [];
  return perms.includes('all') || [].concat(section.area).some((a) => perms.includes(a));
};

const byId = (rows) => Object.fromEntries((rows || []).map((r) => [r.id, r]));

export default function PortalApp({ path }) {
  const [me, setMe] = useState(null);
  const [lookups, setLookups] = useState(null);
  const [error, setError] = useState('');
  const [childId, setChildIdState] = useState(() => Number(localStorage.getItem('schooltrack_child')) || null);

  const loadMe = useCallback(async () => {
    const data = await api('/auth/me');
    setMe(data);
    return data;
  }, []);

  const loadLookups = useCallback(async () => {
    const [classes, subjects, teachers, programmes] = await Promise.all([list('classes'), list('subjects'), list('teachers'), list('programmes')]);
    setLookups({ classes, subjects, teachers, programmes, classMap: byId(classes), subjectMap: byId(subjects), teacherMap: byId(teachers) });
  }, []);

  useEffect(() => {
    if (!session.token) {
      navigate(`/login/${session.role}`, { replace: true });
      return undefined;
    }
    loadMe().catch((e) => setError(e.message));
    const out = (e) => {
      if (e.detail) sessionStorage.setItem('schooltrack_signout_reason', e.detail);
      navigate(`/login/${session.role}`, { replace: true });
    };
    const mustChange = () => loadMe().catch(() => {});
    window.addEventListener('schooltrack:signed-out', out);
    window.addEventListener('schooltrack:password-required', mustChange);
    return () => {
      window.removeEventListener('schooltrack:signed-out', out);
      window.removeEventListener('schooltrack:password-required', mustChange);
    };
  }, [loadMe]);

  // Shared lists load once the account is usable (not while a temporary password must be changed).
  const mustChange = !!me?.user.must_change_password;
  useEffect(() => {
    if (me && !mustChange && !lookups) loadLookups().catch((e) => setError(e.message));
  }, [me, mustChange, lookups, loadLookups]);

  const role = me?.user.role;
  const sections = (SECTIONS[role] || []).filter((s) => allowed(me.user, s));
  const sectionId = path.split('/')[2] || 'home';
  const current = sections.find((s) => s.id === sectionId) || sections[0];

  const children = me?.children || [];
  const child = children.find((c) => c.id === childId) || children[0];
  const setChildId = (id) => {
    localStorage.setItem('schooltrack_child', id);
    setChildIdState(id);
  };

  const go = useCallback((id) => navigate(id === 'home' ? '/portal' : `/portal/${id}`), []);
  const signOut = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    const r = session.role;
    session.clear();
    navigate(`/login/${r}`, { replace: true });
  }, []);

  const value = useMemo(
    () => ({ me, lookups, go, refreshMe: loadMe, refreshLookups: loadLookups, child, children, setChildId, signOut }),
    [me, lookups, go, loadMe, loadLookups, child, children, signOut]
  );

  useEffect(() => {
    if (current) document.title = `${current.label} — McCarthy Hill School`;
  }, [current]);

  if (error) {
    return (
      <div className="portal-boot">
        <p>{error}</p>
        <button className="p-btn p-btn--primary" onClick={signOut}>Back to sign in</button>
      </div>
    );
  }
  if (me && mustChange) {
    return (
      <PortalContext.Provider value={value}>
        <ToastProvider>
          <main className="force-pw">
            <div className="force-pw__card">
              <Logo size={46} />
              <h1>Choose a new password</h1>
              <p>Your password was set by the school office. Please choose your own before continuing, {me.user.name.split(' ')[0]}.</p>
              <PasswordForm forced onDone={() => {}} />
              <button type="button" className="p-btn p-btn--ghost p-btn--block" onClick={signOut}>Sign out</button>
            </div>
          </main>
        </ToastProvider>
      </PortalContext.Provider>
    );
  }
  if (!me || !lookups) return <div className="portal-boot"><Loading text="Opening your portal…" /></div>;

  const Section = current.component;
  return (
    <PortalContext.Provider value={value}>
      <ToastProvider>
        <Shell sections={sections} current={current}>
          <Section key={`${current.id}-${child?.id || ''}`} />
        </Shell>
      </ToastProvider>
    </PortalContext.Provider>
  );
}
