import { useEffect } from 'react';
import Footer from '../components/website/Footer';
import Navbar from '../components/website/navbar';
import PageBanner from '../components/website/PageBanner';
import { pageTitle } from '../config/pages';
import { useHashScroll } from '../hooks/useHashScroll';
import { useSite } from '../services/site';

/** Navbar, page banner and footer shared by every public website page. */
export default function WebsiteLayout({ page, children }) {
  const { school } = useSite();
  useEffect(() => { document.title = pageTitle(page.title, school.name); }, [page.title, school.name]);
  useHashScroll();

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Navbar active={page.key} />
      {page.banner && <PageBanner page={page} />}
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
