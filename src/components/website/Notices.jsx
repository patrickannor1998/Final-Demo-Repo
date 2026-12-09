import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Megaphone, X } from 'lucide-react';
import { formatDate, Reveal, scrollToId } from './ui';
import { NOTICE_CATEGORIES } from '../../data/siteDefaults';
import { useSite } from '../../services/site';

const CAT_COLOR = { Admission: 'blue', Examination: 'orange', PTA: 'teal', Academic: 'indigo', Events: 'purple' };

/**
 * Notices from the school. `compact` (home page) shows the latest four with a link to the Notices page;
 * the Notices page shows them all and highlights one opened from search (?notice=<title>).
 */
export default function Notices({ compact = false }) {
  const [filter, setFilter] = useState('All');
  const [open, setOpen] = useState(null);
  const { notices: NOTICES } = useSite();
  const [highlight] = useState(() => (compact ? null : new URLSearchParams(window.location.search).get('notice')));

  const list = useMemo(() => {
    const filtered = filter === 'All' ? NOTICES : NOTICES.filter((n) => n.category === filter);
    return compact ? filtered.slice(0, 4) : filtered;
  }, [filter, compact, NOTICES]);

  // bring a notice chosen in search into view once the list has loaded
  const target = highlight ? NOTICES.findIndex((n) => n.title === highlight) : -1;
  useEffect(() => {
    if (target >= 0) setTimeout(() => scrollToId(`notice-${target}`), 300);
  }, [target]);

  return (
    <section id="notices" className="section notices">
      <div className="container notices__panel">
        <div className="notices__head">
          <h2><Megaphone size={26} className="notices__icon" /> Latest Notices &amp; Announcements</h2>
          {compact && (
            <a className="link-btn" href="/notices">
              View All <ArrowRight size={14} />
            </a>
          )}
        </div>

        <div className="chips" role="tablist" aria-label="Filter notices">
          {NOTICE_CATEGORIES.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={filter === c}
              className={`chip-btn ${filter === c ? 'is-active' : ''}`}
              onClick={() => setFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="notices__grid">
          {list.map((n, i) => (
            <Reveal
              key={n.title}
              className={`notice-card ${highlight === n.title ? 'is-highlight' : ''}`}
              delay={i * 70}
              id={`notice-${NOTICES.indexOf(n)}`}
            >
              <div className="notice-card__top">
                <span className={`chip tint-${CAT_COLOR[n.category]}`}>{n.category}</span>
                <span className="notice-card__date"><CalendarDays size={14} /> {formatDate(n.date)}</span>
              </div>
              <h3>{n.title}</h3>
              <p>{n.text}</p>
              <button className="notice-card__more" onClick={() => setOpen(n)} aria-label={`Read: ${n.title}`}>
                Read more <ArrowRight size={16} />
              </button>
            </Reveal>
          ))}
          {list.length === 0 && <p className="muted">No notices in this category yet.</p>}
        </div>
      </div>

      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)}>
          <div className="modal__card" onClick={(e) => e.stopPropagation()}>
            <button className="modal__close" aria-label="Close" onClick={() => setOpen(null)}><X size={20} /></button>
            <span className={`chip tint-${CAT_COLOR[open.category]}`}>{open.category}</span>
            <h3 className="modal__title">{open.title}</h3>
            <p className="muted"><CalendarDays size={14} /> Published {formatDate(open.date)}</p>
            <p>{open.text}</p>
            <p className="muted">For further enquiries, please contact the school administration office.</p>
          </div>
        </div>
      )}
    </section>
  );
}
