import { useCallback, useRef, useState } from 'react';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
import { useDismiss } from '../../../hooks/useDismiss';
import { useScrolled } from '../../../hooks/useScrolled';
import { admissionHref } from '../../../lib/links';
import { SearchOverlay } from '../Modals';
import LoginMenu from './LoginMenu';
import MobileMenu from './MobileMenu';
import NavBrand from './NavBrand';
import NavLinks from './NavLinks';

/**
 * Website header: brand, page links, search, portal sign-in and admission.
 * `active` is the key of the current page (see config/pages.js).
 */
export default function Navbar({ active }) {
  const scrolled = useScrolled(40);
  const [openMenu, setOpenMenu] = useState(null); // 'academics' | 'login' | null
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const ref = useRef(null);

  const dismiss = useCallback((why) => {
    setOpenMenu(null);
    if (why === 'escape') setMobileOpen(false);
  }, []);
  useDismiss(ref, dismiss);
  const closeSearch = useCallback(() => setSearch(false), []);

  return (
    <header className={`navbar ${scrolled || mobileOpen ? 'is-scrolled' : ''}`} ref={ref}>
      <div className="container navbar__inner">
        <NavBrand />
        <NavLinks active={active} openMenu={openMenu} setOpenMenu={setOpenMenu} />

        <div className="navbar__actions">
          <button className="icon-btn icon-btn--glass" aria-label="Search the site" onClick={() => setSearch(true)}>
            <Search size={18} />
          </button>
          <LoginMenu open={openMenu === 'login'} onToggle={() => setOpenMenu(openMenu === 'login' ? null : 'login')} />
          <a className="btn btn--primary btn--sm admission-btn" href={admissionHref()}>
            Admission <ArrowRight size={16} />
          </a>
          <button
            className="icon-btn icon-btn--glass hamburger"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <MobileMenu open={mobileOpen} active={active} />
      {search && <SearchOverlay onClose={closeSearch} />}
    </header>
  );
}
