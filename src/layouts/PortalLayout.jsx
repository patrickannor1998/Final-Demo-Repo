import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, ChevronDown, ExternalLink, KeyRound, LogOut, Menu, MonitorSmartphone, UserCircle2, X } from 'lucide-react';
import { PasswordModal } from '../components/portal/PasswordForm';
import SearchButton from '../components/portal/SearchButton';
import { Avatar } from '../components/portal/ui';
import { Logo } from '../components/website/ui';
import { ROLES } from '../config/roles';
import { usePortal } from '../context/PortalContext';
import { timeAgo } from '../lib/format';
import { navigate } from '../lib/router';
import { api, list, save } from '../services/api';

function useOutside(ref, onOut) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onOut();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOut]);
}

function NotificationBell() {
  const { go, me } = usePortal();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, useCallback(() => setOpen(false), []));

  const load = useCallback(() => list('notifications', { limit: 30 }).then(setItems).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    window.addEventListener('schooltrack:notifications', load);
    return () => { clearInterval(t); window.removeEventListener('schooltrack:notifications', load); };
  }, [load, me.user.id]);

  const unread = items.filter((n) => !n.is_read).length;
  const openItem = async (n) => {
    setOpen(false);
    if (!n.is_read) { await save('notifications', n.id, { is_read: 1 }).catch(() => {}); load(); }
    if (n.link) go(n.link);
  };

  return (
    <div className="nb" ref={ref}>
      <button className="p-icon-btn p-icon-btn--lg" aria-label={`Notifications (${unread} unread)`} onClick={() => setOpen((v) => !v)}>
        <Bell size={20} />
        {unread > 0 && <span className="nb__count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="nb__panel">
          <header>
            <strong>Notifications</strong>
            {unread > 0 && (
              <button className="p-link" onClick={async () => { await api('/notifications/read-all', { method: 'POST' }); load(); }}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </header>
          <ul>
            {items.slice(0, 8).map((n) => (
              <li key={n.id}>
                <button className={n.is_read ? '' : 'is-unread'} onClick={() => openItem(n)}>
                  <span className={`nb__dot nb__dot--${n.kind}`} />
                  <span>
                    <strong>{n.title}</strong>
                    {n.message && <small>{n.message}</small>}
                    <em>{timeAgo(n.created_at)}</em>
                  </span>
                </button>
              </li>
            ))}
            {items.length === 0 && <li className="nb__empty">You’re all caught up.</li>}
          </ul>
          <footer><button className="p-link" onClick={() => { setOpen(false); go('notifications'); }}>View all notifications</button></footer>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { me, go, signOut } = usePortal();
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState(false);
  const ref = useRef(null);
  useOutside(ref, useCallback(() => setOpen(false), []));
  const role = ROLES[me.user.role];
  return (
    <div className="um" ref={ref}>
      <button className="um__btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <Avatar name={me.user.name} src={me.profile?.photo} size={36} color={role.color} />
        <span className="um__text"><strong>{me.user.name}</strong><small>{role.short}</small></span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="um__panel">
          <button onClick={() => { setOpen(false); go('profile'); }}><UserCircle2 size={16} /> My profile</button>
          <button onClick={() => { setOpen(false); setPw(true); }}><KeyRound size={16} /> Change password</button>
          <button onClick={() => navigate('/')}><ExternalLink size={16} /> School website</button>
          <button
            onClick={async () => {
              if (!window.confirm('Sign out on every device, including this one?')) return;
              try { await api('/auth/logout-all', { method: 'POST' }); } catch { /* signed out anyway */ }
              signOut();
            }}
          ><MonitorSmartphone size={16} /> Sign out of all devices</button>
          <button className="is-danger" onClick={signOut}><LogOut size={16} /> Sign out</button>
        </div>
      )}
      {pw && <PasswordModal onClose={() => setPw(false)} />}
    </div>
  );
}

function ChildPicker() {
  const { children, child, setChildId, lookups } = usePortal();
  if (!children?.length) return null;
  return (
    <label className="child-picker">
      <Avatar name={child.name} src={child.photo} size={30} color="teal" />
      <span className="sr-only">Select child</span>
      <select value={child.id} onChange={(e) => setChildId(Number(e.target.value))}>
        {children.map((c) => <option key={c.id} value={c.id}>{c.name} · {lookups.classMap[c.class_id]?.name}</option>)}
      </select>
      <ChevronDown size={14} />
    </label>
  );
}

export default function Shell({ sections, current, children }) {
  const { me, go, signOut } = usePortal();
  const [navOpen, setNavOpen] = useState(false);
  const role = ROLES[me.user.role];
  const groups = [...new Set(sections.map((s) => s.group || ''))];

  useEffect(() => { setNavOpen(false); }, [current.id]);

  return (
    <div className={`portal portal--${me.user.role}`}>
      <aside className={`side ${navOpen ? 'is-open' : ''}`}>
        <div className="side__brand">
          <Logo size={42} />
          <span><strong>McCarthy Hill School</strong><small>{role.label}</small></span>
          <button className="p-icon-btn side__close" aria-label="Close menu" onClick={() => setNavOpen(false)}><X size={18} /></button>
        </div>
        <div className="side__space"><span><role.icon size={16} /></span>{role.space}</div>
        <nav className="side__nav" aria-label="Portal navigation">
          {groups.map((g) => (
            <div key={g} className="side__group">
              {g && <div className="side__label">{g}</div>}
              {sections.filter((s) => (s.group || '') === g).map((s) => (
                <a
                  key={s.id}
                  href={s.id === 'home' ? '/portal' : `/portal/${s.id}`}
                  className={`side__link ${s.id === current.id ? 'is-active' : ''}`}
                  onClick={(e) => { e.preventDefault(); go(s.id); }}
                >
                  <s.icon size={18} /> <span>{s.label}</span>
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side__foot">
          <div className="side__me">
            <Avatar name={me.user.name} src={me.profile?.photo} size={38} color={role.color} />
            <span><strong>{me.user.name}</strong><small>{role.short} · {me.user.username}</small></span>
            <button className="p-icon-btn" title="Sign out" aria-label="Sign out" onClick={signOut}><LogOut size={17} /></button>
          </div>
          <span className="side__term">{me.settings.academic_year} · {me.settings.current_term}</span>
        </div>
      </aside>
      {navOpen && <div className="side-scrim" onClick={() => setNavOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="p-icon-btn p-icon-btn--lg topbar__menu" aria-label="Open menu" onClick={() => setNavOpen(true)}><Menu size={20} /></button>
          <div className="topbar__title">
            <small>{role.label}{current.group ? ` / ${current.group}` : ''}</small>
            <strong>{current.label}</strong>
          </div>
          <div className="topbar__right">
            <SearchButton sections={sections} />
            {me.user.role === 'parent' && <ChildPicker />}
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
