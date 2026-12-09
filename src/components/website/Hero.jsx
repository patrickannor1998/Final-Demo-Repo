import { ArrowRight, GraduationCap, Play } from 'lucide-react';
import { Icon } from './ui';
import { FEATURES, LOCAL } from '../../data/siteDefaults';
import { videoEmbed } from '../../lib/video';
import { useSite } from '../../services/site';

const HL = 'Brighter Future';

function Heading({ text }) {
  if (!text) return <>Building a <span className="text-sky">{HL}</span> Through Quality Education</>;
  const i = text.indexOf(HL);
  return i < 0 ? text : <>{text.slice(0, i)}<span className="text-sky">{HL}</span>{text.slice(i + HL.length)}</>;
}

const BOKEH = [
  { top: '14%', left: '38%', size: 70, blur: 6, o: 0.55 },
  { top: '52%', left: '97%', size: 26, blur: 1, o: 0.9 },
  { top: '46%', left: '-2%', size: 110, blur: 10, o: 0.5 },
  { top: '62%', left: '49%', size: 54, blur: 4, o: 0.55 },
  { top: '9%', left: '-3%', size: 80, blur: 8, o: 0.45 },
  { top: '70%', left: '96%', size: 120, blur: 12, o: 0.55 },
  { top: '82%', left: '30%', size: 40, blur: 6, o: 0.35 },
  { top: '6%', left: '72%', size: 46, blur: 8, o: 0.4 },
];

export default function Hero({ onVideo }) {
  const { content: c } = useSite();
  return (
    <section id="home" className="hero">
      {/* Layered background */}
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__glow hero__glow--1" />
        <div className="hero__glow hero__glow--2" />
        <div className="hero__glow hero__glow--3" />
      </div>

      {/* Students photo, blended into the background */}
      <div className="hero__photo" aria-hidden="false">
        <div className="hero__halo" aria-hidden="true" />
        <img src={LOCAL.heroStudents} alt="McCarthy Hill School students working in class" fetchpriority="high" />
        <div className="hero__photo-fade" aria-hidden="true" />
      </div>

      {/* Bokeh lights */}
      <div className="hero__bokeh" aria-hidden="true">
        {BOKEH.map((b, i) => (
          <span
            key={i}
            style={{
              top: b.top,
              left: b.left,
              width: b.size,
              height: b.size,
              filter: `blur(${b.blur}px)`,
              opacity: b.o,
              animationDelay: `${i * 0.7}s`,
            }}
          />
        ))}
      </div>

      <div className="hero__script" aria-hidden="true">
        <span>{c.hero_script_1 || 'Little Minds,'}</span>
        <span>{c.hero_script_2 || 'Big Futures'}</span>
        <svg viewBox="0 0 160 24" className="hero__swash">
          <path d="M4 18 C 50 6, 100 2, 156 6" />
          <path d="M30 22 C 70 14, 110 12, 150 13" />
        </svg>
      </div>

      <div className="container hero__content">
        <span className="badge-pill">
          <GraduationCap size={16} /> {c.hero_badge || 'Welcome to McCarthy Hill School'}
        </span>
        <h1>
          <Heading text={c.hero_heading} />
        </h1>
        <p>
          {c.hero_text || 'Welcome to McCarthy Hill School, where parents, teachers and students connect to create a better learning experience. Stay informed about academic progress, school activities, assignments and daily school meals.'}
        </p>
        <div className="hero__ctas">
          <a className="btn btn--primary btn--lg" href="/about">
            Explore Our School <ArrowRight size={18} />
          </a>
          {videoEmbed(c.video_url) && (
            <button className="btn btn--outline-light btn--lg" onClick={onVideo}>
              <span className="play-dot"><Play size={12} fill="currentColor" /></span> Watch Video
            </button>
          )}
        </div>
      </div>

      {/* Floating feature cards */}
      <div className="container features">
        {FEATURES.map((f, i) => (
          <a
            key={f.title}
            className="feature-card"
            style={{ animationDelay: `${150 + i * 110}ms` }}
            href={`/${f.target}`}
          >
            <span className={`icon-circle bg-${f.color}`}>
              <Icon name={f.icon} size={24} />
            </span>
            <span className="feature-card__body">
              <strong>{f.title}</strong>
              <small>{f.text}</small>
            </span>
            <ArrowRight size={18} className="feature-card__arrow" />
          </a>
        ))}
      </div>
    </section>
  );
}
