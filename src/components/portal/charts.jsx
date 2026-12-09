import { useEffect, useId, useState } from 'react';
import { Award, Bell, CalendarCheck, ClipboardCheck, FileText, LogIn, Megaphone, MessageSquare, Trophy, UserPlus, Utensils } from 'lucide-react';
import { useWidth } from '../../hooks/useWidth';

export const BLUE = '#2563eb';

/** Ordinal blue ramp, darkest first (lightest step still clears 2:1 on white). */
export const BLUE_RAMP = ['#0e3d7e', '#1757ac', '#2370cd', '#338ced', '#6aabf1', '#84b9f3'];

/** Status colours: never used for series; always shown with a label. */
export const STATUS = { good: '#0aac23', warning: '#f2a600', critical: '#dc3c3d', neutral: '#94a3b8' };

const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
};

/** Gridline values from lo to hi, preferring whole-number steps (4, 5, 3 or 2 intervals). */
const tickValues = (lo, hi) => {
  const span = hi - lo;
  const n = [4, 5, 3, 2].find((k) => span >= k && Number.isInteger(span / k)) || 4;
  return Array.from({ length: n + 1 }, (_, i) => lo + (span * i) / n);
};

const fmt = (v, suffix = '') => (v == null || Number.isNaN(v) ? '—' : `${Math.round(v * 10) / 10}${suffix}`);

// ---------------- area / line ----------------
export function AreaChart({ data, height = 230, suffix = '', min, max, label = 'Value', color = BLUE }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const gid = useId().replace(/:/g, '');
  const pad = { l: 40, r: 14, t: 14, b: 28 };
  const vals = data.map((d) => d.value).filter((v) => v != null);
  const lo = min ?? Math.max(0, Math.floor((Math.min(...vals) - 5) / 10) * 10);
  const hi = max ?? niceMax(Math.max(...vals));
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const x = (i) => pad.l + (data.length > 1 ? (i / (data.length - 1)) * w : w / 2);
  const y = (v) => pad.t + h - ((v - lo) / (hi - lo || 1)) * h;
  const pts = data.map((d, i) => [x(i), y(d.value ?? lo)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${pad.t + h} L${pts[0][0]},${pad.t + h} Z` : '';
  const ticks = tickValues(lo, hi);
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 70))));

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - pad.l) / (w || 1)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <div className="chart" ref={ref} style={{ height }}>
      {width > 0 && data.length > 0 && (
        <svg width={width} height={height} role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${fmt(d.value, suffix)}`).join(', ')}`}
          onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          <defs>
            <linearGradient id={`g${gid}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} className="chart__grid" />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="chart__tick">{fmt(t, suffix)}</text>
            </g>
          ))}
          {data.map((d, i) => ((i % every === 0 && data.length - 1 - i >= Math.max(1, every * 0.75)) || i === data.length - 1) && (
            <text key={d.label} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="chart__tick">{d.label}</text>
          ))}
          <path d={area} fill={`url(#g${gid})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {hover != null && (
            <g>
              <line x1={pts[hover][0]} x2={pts[hover][0]} y1={pad.t} y2={pad.t + h} className="chart__cross" />
              <circle cx={pts[hover][0]} cy={pts[hover][1]} r="5" fill={color} stroke="#fff" strokeWidth="2" />
            </g>
          )}
          <rect x={pad.l} y={pad.t} width={w} height={h} fill="transparent" />
        </svg>
      )}
      {hover != null && data[hover] && (
        <div className="chart__tip" style={{ left: Math.min(Math.max(pts[hover][0], 70), width - 70), top: Math.max(pts[hover][1] - 12, 8) }}>
          <small>{data[hover].label}</small><strong>{fmt(data[hover].value, suffix)}</strong>
        </div>
      )}
    </div>
  );
}

// ---------------- bars ----------------
export function BarChart({ data, height = 220, max, suffix = '', label = 'Value', colors, onBarClick }) {
  const [hover, setHover] = useState(null);
  const vals = data.map((d) => d.value || 0);
  const hi = max ?? niceMax(Math.max(1, ...vals));
  const ticks = tickValues(0, hi);
  const top = vals.indexOf(Math.max(...vals));
  return (
    <div className="bars" style={{ height }} role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${fmt(d.value, suffix)}`).join(', ')}`}>
      <div className="bars__grid" aria-hidden="true">
        {[...ticks].reverse().map((t) => <span key={t}><em>{fmt(t, suffix)}</em></span>)}
      </div>
      <div className="bars__plot">
        {data.map((d, i) => {
          const c = colors?.[i] || d.color || BLUE;
          return (
            <div key={d.label} className={`bars__col ${hover === i ? 'is-hover' : ''}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              onClick={onBarClick ? () => onBarClick(d) : undefined} style={{ cursor: onBarClick ? 'pointer' : undefined }}>
              <div className="bars__track">
                {(hover === i || (hover == null && i === top)) && d.value != null && (
                  <span className="bars__val" style={{ bottom: `${((d.value || 0) / hi) * 100}%` }}>{fmt(d.value, suffix)}</span>
                )}
                <span className="bars__bar" style={{ height: `${((d.value || 0) / hi) * 100}%`, background: c }} />
              </div>
              <span className="bars__label" title={d.full || d.label}>{d.label}</span>
              {hover === i && d.full && <span className="bars__tip">{d.full}: <strong>{fmt(d.value, suffix)}</strong></span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- donut ----------------
export function DonutChart({ segments, size = 156, thickness = 18, center, sub, label = 'Breakdown' }) {
  const [active, setActive] = useState(null);
  const total = segments.reduce((a, s) => a + (s.value || 0), 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = segments.filter((s) => s.value).length > 1 ? 2 : 0;
  let acc = 0;
  const shown = active != null ? segments[active] : null;
  return (
    <div className="donut">
      <div className="donut__ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#edf1f9" strokeWidth={thickness} />
          {total > 0 && segments.map((s, i) => {
            const len = ((s.value || 0) / total) * c;
            const el = s.value ? (
              <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={active === i ? thickness + 4 : thickness}
                strokeDasharray={`${Math.max(0, len - gap)} ${c}`} strokeDashoffset={-acc} transform={`rotate(-90 ${size / 2} ${size / 2})`}
                onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} style={{ transition: 'stroke-width .15s' }} />
            ) : null;
            acc += len;
            return el;
          })}
        </svg>
        <div className="donut__center">
          <strong>{shown ? shown.value : center}</strong>
          <small>{shown ? shown.label : sub}</small>
        </div>
      </div>
      <ul className="donut__legend">
        {segments.map((s, i) => (
          <li key={s.label} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className={active === i ? 'is-active' : ''}>
            <span className="donut__key" style={{ background: s.color }} />
            <span>{s.label}</span>
            <strong>{s.value}</strong>
            <em>{total ? Math.round(((s.value || 0) / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------- progress ring ----------------
export function Ring({ value, size = 96, stroke = 10, color = BLUE, label, sub }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label || 'Progress'}: ${Math.round(v)}%`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#edf1f9" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring__center"><strong>{label ?? `${Math.round(v)}%`}</strong>{sub && <small>{sub}</small>}</div>
    </div>
  );
}

// ---------------- sparkline (decorative trend in stat cards) ----------------
export function Sparkline({ values, color = BLUE, height = 34 }) {
  const gid = useId().replace(/:/g, '');
  const v = (values || []).filter((n) => n != null);
  if (v.length < 2) return null;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const pts = v.map((n, i) => [(i / (v.length - 1)) * 100, 30 - ((n - lo) / (hi - lo || 1)) * 26 - 2]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" style={{ height }} aria-hidden="true">
      <defs><linearGradient id={`s${gid}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".2" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L100,32 L0,32 Z`} fill={`url(#s${gid})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

// ---------------- recent activity ----------------
const FEED = {
  task: [FileText, 'blue'], homework: [FileText, 'blue'], result: [Award, 'green'], grade: [Award, 'green'], attendance: [CalendarCheck, 'red'],
  meal: [Utensils, 'orange'], notice: [Megaphone, 'purple'], activity: [Trophy, 'teal'], message: [MessageSquare, 'blue'],
  submission: [ClipboardCheck, 'indigo'], feedback: [MessageSquare, 'orange'], admission: [UserPlus, 'teal'], login: [LogIn, 'gray'],
};

export function ActivityFeed({ items, onOpen, empty = 'Nothing new yet.', timeAgo }) {
  if (!items) return <div className="p-loading">Loading…</div>;
  if (!items.length) return <div className="p-empty"><Bell size={30} /><strong>{empty}</strong></div>;
  return (
    <ol className="feed">
      {items.map((it, i) => {
        const [I, color] = FEED[it.kind] || [Bell, 'blue'];
        const Tag = onOpen && it.link ? 'button' : 'div';
        return (
          <li key={it.id ?? i} className={it.unread ? 'is-unread' : ''}>
            <span className={`feed__icon tint-${color}`}><I size={15} /></span>
            <Tag className="feed__body" onClick={onOpen && it.link ? () => onOpen(it) : undefined}>
              <strong>{it.title}</strong>
              {it.text && <span>{it.text}</span>}
              <small>{timeAgo ? timeAgo(it.time) : it.time}</small>
            </Tag>
          </li>
        );
      })}
    </ol>
  );
}

/** Counts up to a number once (for hero KPIs). */
export function CountUp({ value, suffix = '', duration = 800 }) {
  const [n, setN] = useState(0);
  const num = Number(value);
  useEffect(() => {
    if (Number.isNaN(num)) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(num); return undefined; }
    let raf;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(num * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [num, duration]);
  if (Number.isNaN(num)) return <>{value}</>;
  return <>{Number.isInteger(num) ? Math.round(n) : Math.round(n * 10) / 10}{suffix}</>;
}
