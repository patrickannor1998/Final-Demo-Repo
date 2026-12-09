import { NAV_LINKS } from '../../../data/siteDefaults';
import NavDropdown from './NavDropdown';

/** The desktop menu: one link per page, in a glass pill. */
export default function NavLinks({ active, openMenu, setOpenMenu }) {
  return (
    <nav className="navbar__pill" aria-label="Main navigation">
      {NAV_LINKS.map((link) =>
        link.children ? (
          <NavDropdown
            key={link.key}
            link={link}
            active={active === link.key}
            open={openMenu === link.key}
            onToggle={() => setOpenMenu(openMenu === link.key ? null : link.key)}
          />
        ) : (
          <a
            key={link.key}
            href={link.href}
            className={`nav-link ${active === link.key ? 'is-active' : ''}`}
            aria-current={active === link.key ? 'page' : undefined}
          >
            {link.label}
          </a>
        )
      )}
    </nav>
  );
}
