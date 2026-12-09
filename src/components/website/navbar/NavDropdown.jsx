import { ChevronDown } from 'lucide-react';

/** A menu item with sub-pages (e.g. Academics). The label opens the list; each entry is a link. */
export default function NavDropdown({ link, active, open, onToggle }) {
  return (
    <div className={`nav-dropdown ${open ? 'is-open' : ''}`}>
      <button
        className={`nav-link ${active ? 'is-active' : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={onToggle}
      >
        {link.label} <ChevronDown size={14} className="chev" />
      </button>
      <div className="dropdown-panel">
        <a className="dropdown-item" href={link.href}>
          <span>All {link.label.toLowerCase()}</span>
          <small>Overview</small>
        </a>
        {link.children.map((c) => (
          <a key={c.label} className="dropdown-item" href={c.href}>
            <span>{c.label}</span>
            <small>{c.hint}</small>
          </a>
        ))}
      </div>
    </div>
  );
}
