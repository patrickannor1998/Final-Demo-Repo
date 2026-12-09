import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { LOGIN_ROLES, NAV_LINKS } from '../../../data/siteDefaults';
import { admissionHref, loginHref } from '../../../lib/links';
import { ROLE_ICONS } from './LoginMenu';

/** Full menu shown under the navbar on tablets and phones. */
export default function MobileMenu({ open, active }) {
  // stop the page behind from scrolling while the menu is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <div className={`mobile-menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <nav className="mobile-menu__panel" aria-label="Mobile navigation">
        {NAV_LINKS.map((link) => (
          <div key={link.key}>
            <a className={`mobile-link ${active === link.key ? 'is-active' : ''}`} href={link.href} tabIndex={open ? 0 : -1}>
              {link.label}
            </a>
            {link.children && (
              <div className="mobile-sub">
                {link.children.map((c) => (
                  <a key={c.label} href={c.href} tabIndex={open ? 0 : -1}>
                    {c.label} <small>{c.hint}</small>
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="mobile-menu__label">Portals</div>
        <div className="mobile-logins">
          {LOGIN_ROLES.map((r) => {
            const RIcon = ROLE_ICONS[r.key];
            return (
              <a key={r.key} href={loginHref(r.key)} tabIndex={open ? 0 : -1}>
                <span className={`icon-circle icon-circle--sm bg-${r.color}`}><RIcon size={15} /></span>
                {r.label}
              </a>
            );
          })}
        </div>
        <a className="btn btn--primary btn--block" href={admissionHref()} tabIndex={open ? 0 : -1}>
          Apply for Admission <ArrowRight size={16} />
        </a>
      </nav>
    </div>
  );
}
