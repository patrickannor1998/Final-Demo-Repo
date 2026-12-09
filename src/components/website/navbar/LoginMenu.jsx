import { BookUser, ChevronDown, GraduationCap, LogIn, ShieldCheck, User } from 'lucide-react';
import { LOGIN_ROLES } from '../../../data/siteDefaults';
import { loginHref } from '../../../lib/links';

export const ROLE_ICONS = { parent: User, student: GraduationCap, teacher: BookUser, admin: ShieldCheck };

/** "Login" button with one sign-in link per portal. */
export default function LoginMenu({ open, onToggle }) {
  return (
    <div className={`nav-dropdown nav-dropdown--right ${open ? 'is-open' : ''}`}>
      <button className="btn btn--glass btn--sm" aria-expanded={open} aria-haspopup="true" onClick={onToggle}>
        <LogIn size={16} /> Login <ChevronDown size={14} className="chev" />
      </button>
      <div className="dropdown-panel dropdown-panel--login">
        {LOGIN_ROLES.map((r) => {
          const RIcon = ROLE_ICONS[r.key];
          return (
            <a key={r.key} className="login-item" href={loginHref(r.key)}>
              <span className={`icon-circle icon-circle--sm bg-${r.color}`}><RIcon size={16} /></span>
              <span>
                <strong>{r.label}</strong>
                <small>{r.desc}</small>
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
