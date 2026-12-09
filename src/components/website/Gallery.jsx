import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Expand, MapPin, X } from 'lucide-react';
import { Icon, Reveal, SectionHeading, SmartImg } from './ui';
import { GALLERY_FILTERS } from '../../data/siteDefaults';
import { useSite } from '../../services/site';

export function Activities() {
  const { activities: ACTIVITIES } = useSite();
  return (
    <section id="activities" className="section activities">
      <div className="container">
        <SectionHeading
          eyebrow="Upcoming Activities"
          title="School Life Beyond"
          highlight="the Classroom"
          text="Sports, culture, science and celebrations — there is always something exciting happening at McCarthy Hill School."
          align="center"
        />
        <div className="activities__grid">
          {ACTIVITIES.map((a, i) => (
            <Reveal key={a.title} className="activity-card" delay={i * 90}>
              <div className={`activity-card__date bg-${a.color}`}>
                <strong>{a.day}</strong>
                <small>{a.month}</small>
              </div>
              <div className="activity-card__body">
                <h3>{a.title}</h3>
                <span><Clock size={14} /> {a.time}</span>
                <span><MapPin size={14} /> {a.place}</span>
              </div>
              <span className={`icon-square tint-${a.color}`}><Icon name={a.icon} size={18} /></span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Gallery() {
  const [filter, setFilter] = useState('All');
  const [index, setIndex] = useState(null);
  const { gallery: GALLERY } = useSite();
  const items = filter === 'All' ? GALLERY : GALLERY.filter((g) => g.category === filter);

  const close = useCallback(() => setIndex(null), []);
  const step = useCallback(
    (d) => setIndex((i) => (i === null ? i : (i + d + items.length) % items.length)),
    [items.length]
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, close, step]);

  return (
    <section id="gallery" className="section gallery">
      <div className="container">
        <div className="section-row">
          <SectionHeading eyebrow="School Activities & Gallery" title="Moments That" highlight="Inspire Us" />
          <div className="chips" role="tablist" aria-label="Filter gallery">
            {GALLERY_FILTERS.map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                className={`chip-btn ${filter === f ? 'is-active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="gallery__grid">
          {items.map((g, i) => (
            <button
              key={g.title}
              className={`gallery-item ${g.size ? `gallery-item--${g.size}` : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Open photo: ${g.title}`}
            >
              <SmartImg src={g.image} alt={g.title} />
              <span className="gallery-item__overlay">
                <span className="chip chip--glass">{g.category}</span>
                <strong>{g.title}</strong>
                <Expand size={18} className="gallery-item__zoom" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {index !== null && items[index] && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={items[index].title} onClick={close}>
          <button className="lightbox__btn lightbox__close" aria-label="Close" onClick={close}><X size={22} /></button>
          <button className="lightbox__btn lightbox__prev" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); step(-1); }}>
            <ChevronLeft size={26} />
          </button>
          <figure onClick={(e) => e.stopPropagation()}>
            <SmartImg src={items[index].image} alt={items[index].title} />
            <figcaption>
              <span className="chip chip--glass">{items[index].category}</span> {items[index].title}
              <small>{index + 1} / {items.length}</small>
            </figcaption>
          </figure>
          <button className="lightbox__btn lightbox__next" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); step(1); }}>
            <ChevronRight size={26} />
          </button>
        </div>
      )}
    </section>
  );
}
