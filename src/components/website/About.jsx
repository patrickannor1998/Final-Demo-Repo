import { useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import { Counter, Icon, Reveal, SmartImg } from './ui';
import { LOCAL, STATS } from '../../data/siteDefaults';
import { useSite } from '../../services/site';

export default function About() {
  const [more, setMore] = useState(false);
  const { school: SCHOOL, content } = useSite();

  return (
    <section id="about" className="section about">
      <div className="container about__grid">
        <Reveal className="about__media">
          <SmartImg src={LOCAL.campus} fallback={LOCAL.building} alt="McCarthy Hill School campus" className="about__img" />
          <span className="location-badge">
            <span className="location-badge__pin"><MapPin size={16} /></span>
            {SCHOOL.location}
          </span>
        </Reveal>

        <Reveal className="about__text" delay={120}>
          <span className="eyebrow">About Our School</span>
          <h2>
            Building Character <br />
            Through <span className="text-gradient">Education</span>
          </h2>
          <p>
            {content.about_text || 'McCarthy Hill School is a modern Ghanaian basic school committed to high-quality education, strong moral values and the all-round development of every child. Through our digital platform, parents, teachers and pupils stay connected every day — from homework and results to attendance and school meals.'}
          </p>
          {more && (
            <ul className="check-list">
              <li><CheckCircle2 size={18} /> GES-approved curriculum from KG to JHS 3</li>
              <li><CheckCircle2 size={18} /> Safe, child-friendly campus with modern classrooms</li>
              <li><CheckCircle2 size={18} /> Real-time updates for parents through the McCarthy Hill School app</li>
              <li><CheckCircle2 size={18} /> Daily nutritious meals through our school feeding programme</li>
            </ul>
          )}
          <button className="btn btn--primary" onClick={() => setMore((v) => !v)}>
            {more ? 'Show Less' : 'Learn More'} <ArrowRight size={16} className={more ? 'rot-90' : ''} />
          </button>
        </Reveal>

        <Reveal className="about__stats" delay={220}>
          {STATS.map((s) => (
            <div key={s.label} className="stat">
              <span className={`icon-square tint-${s.color}`}>
                <Icon name={s.icon} size={20} />
              </span>
              <span>
                <strong><Counter value={s.value} suffix={s.suffix} /></strong>
                <small>{s.label}</small>
              </span>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
