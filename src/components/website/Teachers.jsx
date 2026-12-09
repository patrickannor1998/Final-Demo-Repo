import { Mail } from 'lucide-react';
import { Reveal, SectionHeading, SmartImg } from './ui';
import { useSite } from '../../services/site';

export default function Teachers() {
  const { teachers: TEACHERS } = useSite();
  return (
    <section id="teachers" className="section teachers">
      <div className="container">
        <SectionHeading
          eyebrow="Meet Our Educators"
          title="Dedicated &"
          highlight="Qualified Teachers"
          text="Our trained teachers bring patience, passion and experience to every classroom."
          align="center"
        />
        <div className="teachers__grid">
          {TEACHERS.map((t, i) => (
            <Reveal key={t.name} className="teacher-card" delay={i * 100}>
              <div className="teacher-card__photo">
                <SmartImg src={t.image} alt={t.name} />
              </div>
              <div className="teacher-card__body">
                <h3>{t.name}</h3>
                <span className="teacher-card__role">{t.role}</span>
                <small>{t.subject}</small>
              </div>
              <a className="teacher-card__mail" href="/contact" aria-label={`Contact ${t.name}`}>
                <Mail size={16} />
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
