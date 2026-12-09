import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { NAV_LINKS } from '../../data/siteDefaults';
import { videoEmbed } from '../../lib/video';
import { slug } from '../../lib/links';
import { useSite } from '../../services/site';

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);
}

export function VideoModal({ onClose }) {
  useEscape(onClose);
  const { content, school } = useSite();
  const video = videoEmbed(content.video_url);
  const title = `${school.name} video`;
  return (
    <div className="modal modal--dark" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="video-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal__close modal__close--light" aria-label="Close" onClick={onClose}><X size={20} /></button>
        <div className="video-card__frame">
          {video?.kind === 'iframe' && (
            <iframe src={video.src} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          )}
          {video?.kind === 'file' && <video src={video.src} controls autoPlay playsInline />}
          {!video && <p className="video-card__missing">This video is not available right now.</p>}
        </div>
      </div>
    </div>
  );
}

export function SearchOverlay({ onClose }) {
  useEscape(onClose);
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus(), []);
  const { programmes: PROGRAMMES, notices: NOTICES, teachers: TEACHERS, activities: ACTIVITIES } = useSite();

  const index = useMemo(
    () => [
      ...NAV_LINKS.map((l) => ({ type: 'Page', title: l.label, href: l.href })),
      ...PROGRAMMES.map((p) => ({ type: 'Programme', title: `${p.name} (${p.levels})`, href: `/academics#${slug(p.name)}` })),
      ...NOTICES.map((n) => ({ type: 'Notice', title: n.title, href: `/notices?notice=${encodeURIComponent(n.title)}` })),
      ...TEACHERS.map((t) => ({ type: 'Teacher', title: `${t.name} — ${t.role}`, href: '/teachers' })),
      ...ACTIVITIES.map((a) => ({ type: 'Activity', title: a.title, href: '/activities' })),
    ],
    [PROGRAMMES, NOTICES, TEACHERS, ACTIVITIES]
  );

  const results = q.trim()
    ? index.filter((i) => i.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8)
    : index.filter((i) => i.type === 'Notice').slice(0, 4);

  // each result is a page of the website; open it
  const pick = (r) => window.location.assign(r.href);

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search" onClick={onClose}>
      <div className="search-box" onClick={(e) => e.stopPropagation()}>
        <div className="search-box__input">
          <Search size={20} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search notices, programmes, teachers…"
            onKeyDown={(e) => e.key === 'Enter' && results[0] && pick(results[0])}
          />
          <button className="icon-btn" aria-label="Close search" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="search-box__label">{q.trim() ? `${results.length} result(s)` : 'Latest notices'}</div>
        <ul className="search-box__results">
          {results.map((r) => (
            <li key={r.type + r.title}>
              <a href={r.href}>
                <span className="chip tint-blue">{r.type}</span>
                <span>{r.title}</span>
                <ArrowRight size={16} />
              </a>
            </li>
          ))}
          {results.length === 0 && <li className="muted search-box__empty">No results for “{q}”.</li>}
        </ul>
      </div>
    </div>
  );
}
