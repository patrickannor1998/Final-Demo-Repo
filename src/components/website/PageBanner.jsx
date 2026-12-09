import { ChevronRight } from 'lucide-react';

/** Title band at the top of every page except Home, with a breadcrumb back to the home page. */
export default function PageBanner({ page }) {
  const b = page.banner;
  return (
    <section className="page-banner">
      <div className="page-banner__bokeh" aria-hidden="true"><span /><span /><span /><span /></div>
      <div className="container page-banner__inner">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{page.label}</span>
        </nav>
        {b.eyebrow && <span className="page-banner__eyebrow">{b.eyebrow}</span>}
        <h1>{b.title} {b.highlight && <span className="text-sky">{b.highlight}</span>}</h1>
        {b.text && <p>{b.text}</p>}
      </div>
    </section>
  );
}
