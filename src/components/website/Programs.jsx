import { useState } from 'react';
import { ArrowRight, Check, Clock, X } from 'lucide-react';
import { Icon, Reveal, SectionHeading, SmartImg } from './ui';
import { LOCAL } from '../../data/siteDefaults';
import { useSite } from '../../services/site';
import { admissionHref, slug } from '../../lib/links';

export default function Programs() {
  const [open, setOpen] = useState(null);
  const { programmes: PROGRAMMES } = useSite();

  return (
    <section id="academics" className="section programs">
      <div className="container">
        <div className="section-row">
          <SectionHeading
            eyebrow="Our Academic Programmes"
            title="Explore Our"
            highlight="Programmes"
            text="A complete basic-school journey — from the first day of Kindergarten to the BECE."
          />
        </div>

        <div className="programs__grid">
          {PROGRAMMES.map((p, i) => (
            <Reveal key={p.name} id={slug(p.name)} className={`program-card program-card--${p.color}`} delay={i * 120}>
              <div className="program-card__media">
                <SmartImg src={p.image} fallback={LOCAL.students} alt={`${p.name} pupils`} />
                <span className={`icon-circle bg-${p.color} program-card__icon`}>
                  <Icon name={p.icon} size={24} />
                </span>
              </div>
              <div className="program-card__body">
                <div className="program-card__meta">
                  <span className={`chip tint-${p.color}`}>{p.levels}</span>
                  <span className="muted"><Clock size={14} /> {p.age}</span>
                </div>
                <h3>{p.name}</h3>
                <p>{p.text}</p>
                <button className="btn btn--soft" onClick={() => setOpen(p)}>
                  View Programme <ArrowRight size={16} />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={open.name} onClick={() => setOpen(null)}>
          <div className="modal__card modal__card--wide" onClick={(e) => e.stopPropagation()}>
            <button className="modal__close" aria-label="Close" onClick={() => setOpen(null)}><X size={20} /></button>
            <div className="program-modal">
              <SmartImg src={open.image} fallback={LOCAL.students} alt={open.name} className="program-modal__img" />
              <div>
                <span className={`chip tint-${open.color}`}>{open.levels} · {open.age}</span>
                <h3>{open.name}</h3>
                <p>{open.text}</p>
                <ul className="check-list">
                  {open.points.map((pt) => (
                    <li key={pt}><Check size={18} /> {pt}</li>
                  ))}
                </ul>
                <a className="btn btn--primary" href={admissionHref(open.name)}>
                  Apply for {open.name} <ArrowRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
