import { useEffect, useRef, useState } from 'react';
import { Baby, BookOpen, CalendarDays, Circle, Flag, FlaskConical, GraduationCap, HeartHandshake, ImageIcon, Music, TrendingUp, Trophy, Users } from 'lucide-react';

const ICONS = {
  BookOpen, Users, Trophy, HeartHandshake, CalendarDays,
  GraduationCap, TrendingUp, Baby, FlaskConical, Flag, Music,
};

/** Render a lucide icon by name (used for data-driven content). */
export function Icon({ name, size = 22, ...rest }) {
  const Cmp = ICONS[name] || Circle;
  return <Cmp size={size} {...rest} />;
}

/** Image that falls back to another source, then to a branded placeholder. */
export function SmartImg({ src, fallback, alt, className = '', style }) {
  const [current, setCurrent] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrent(src);
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div className={`img-fallback ${className}`} style={style} role="img" aria-label={alt}>
        <ImageIcon size={34} />
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={current}
      alt={alt}
      loading="lazy"
      className={className}
      style={style}
      onError={() => {
        if (fallback && current !== fallback) setCurrent(fallback);
        else setFailed(true);
      }}
    />
  );
}

/** The McCarthy Hill School logo, tinted blue on a white badge (or white on dark). */
export function Logo({ variant = 'badge', size = 52 }) {
  return (
    <span className={`logo logo--${variant}`} style={{ width: size, height: size }}>
      <img src="/images/logo.jpg" alt="McCarthy Hill School logo" />
    </span>
  );
}

/** Fade/slide elements in when they scroll into view. */
export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** Animated number counter. */
export function Counter({ value, suffix = '' }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const dur = 1400;
      const tick = (t) => {
        const p = Math.min(1, (t - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        setN(Math.round(value * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <span ref={ref}>
      {n.toLocaleString('en-GB')}
      {suffix}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, highlight, text, align = 'left', light = false }) {
  return (
    <div className={`section-heading section-heading--${align} ${light ? 'is-light' : ''}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>
        {title} {highlight && <span className="text-gradient">{highlight}</span>}
      </h2>
      {text && <p>{text}</p>}
    </div>
  );
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 112; // clear the fixed navbar
  window.scrollTo({ top, behavior: 'smooth' });
}

export function formatDate(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
