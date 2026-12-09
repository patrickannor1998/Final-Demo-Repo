import { Quote, Star } from 'lucide-react';
import { Reveal, SectionHeading, SmartImg } from './ui';
import { TESTIMONIALS } from '../../data/siteDefaults';

export default function Testimonials() {
  return (
    <section id="testimonials" className="section testimonials">
      <div className="container">
        <SectionHeading
          eyebrow="Testimonials"
          title="What Parents &"
          highlight="Students Say"
          text="Real experiences from the families who make up the McCarthy Hill School community."
          align="center"
        />
        <div className="testimonials__grid">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} className="testimonial-card" delay={i * 120}>
              <Quote size={38} className="testimonial-card__quote" />
              <div className="stars" aria-label={`${t.rating} out of 5 stars`}>
                {Array.from({ length: t.rating }).map((_, k) => (
                  <Star key={k} size={16} fill="currentColor" />
                ))}
              </div>
              <p>“{t.text}”</p>
              <div className="testimonial-card__person">
                <SmartImg src={t.image} alt={t.name} className="avatar" />
                <span>
                  <strong>{t.name}</strong>
                  <small>{t.role}</small>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
