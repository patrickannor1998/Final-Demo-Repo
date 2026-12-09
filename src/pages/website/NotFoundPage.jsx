import { ArrowRight, Search } from 'lucide-react';
import { NAV_LINKS } from '../../data/siteDefaults';
import WebsiteLayout from '../../layouts/WebsiteLayout';

const PAGE = {
  key: null, label: 'Page not found', title: 'Page Not Found',
  banner: { eyebrow: 'Error 404', title: 'Page not', highlight: 'found', text: 'The address may be mistyped, or the page may have moved.' },
};

/** Shown for any address that is not a page of the site. */
export default function NotFoundPage() {
  return (
    <WebsiteLayout page={PAGE}>
      <section className="section not-found">
        <div className="container not-found__card">
          <span className="not-found__icon"><Search size={26} /></span>
          <h2>Try one of these pages</h2>
          <ul className="not-found__links">
            {NAV_LINKS.map((l) => (
              <li key={l.key}><a href={l.href}>{l.label} <ArrowRight size={15} /></a></li>
            ))}
          </ul>
        </div>
      </section>
    </WebsiteLayout>
  );
}
