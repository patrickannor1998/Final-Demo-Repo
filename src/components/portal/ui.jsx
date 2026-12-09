import { useState } from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { BarChart, Sparkline } from './charts';
import { initials } from '../../lib/format';

// ---------- layout pieces ----------
export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="p-header">
      <div className="p-header__text">
        {Icon && <span className="p-header__icon"><Icon size={22} /></span>}
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="p-header__actions">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon: Icon, actions, children, className = '', pad = true, accent }) {
  return (
    <section className={`p-card ${accent ? `p-card--${accent}` : ''} ${className}`}>
      {(title || actions) && (
        <header className="p-card__head">
          <h2>{Icon && <Icon size={18} />} {title}</h2>
          {actions && <div className="p-card__actions">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'p-card__body' : ''}>{children}</div>
    </section>
  );
}

export function Stat({ icon: Icon, label, value, hint, color = 'blue', onClick, trend, delta, deltaGood }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`p-stat p-stat--${color} ${trend ? 'has-trend' : ''}`} onClick={onClick}>
      <span className="p-stat__top">
        <span className="p-stat__icon"><Icon size={20} /></span>
        {delta != null && delta !== '' && <span className={`p-delta ${deltaGood === false ? 'is-down' : deltaGood ? 'is-up' : ''}`}>{delta}</span>}
      </span>
      <span className="p-stat__body">
        <strong>{value}</strong>
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      {trend && <Sparkline values={trend} />}
    </Tag>
  );
}

export const Badge = ({ children, color = 'blue' }) => <span className={`p-badge p-badge--${color}`}>{children}</span>;

const STATUS_COLORS = {
  Present: 'green', Late: 'orange', Absent: 'red', Excused: 'purple', Submitted: 'blue', Graded: 'green', Pending: 'orange',
  Reviewed: 'blue', Accepted: 'green', Rejected: 'red', 'Under Review': 'blue', 'Assessment Scheduled': 'purple', Approved: 'green', Waitlisted: 'orange', Enrolled: 'teal', New: 'orange', Resolved: 'green', Overdue: 'red', 'Not submitted': 'gray',
  Published: 'green', Draft: 'gray', Active: 'green', Disabled: 'red', 'Temporary password': 'orange', A: 'green', B: 'teal', C: 'blue', D: 'indigo', E: 'orange', F: 'red',
};

export const StatusBadge = ({ status }) => <Badge color={STATUS_COLORS[status] || 'gray'}>{status}</Badge>;

export function Avatar({ name, src, size = 40, color }) {
  const [broken, setBroken] = useState(false);
  return src && !broken ? (
    <img className="p-avatar" src={src} alt={name} style={{ width: size, height: size }} onError={() => setBroken(true)} />
  ) : (
    <span className={`p-avatar p-avatar--initials ${color ? `bg-${color}` : ''}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials(name)}
    </span>
  );
}

export function Empty({ icon: Icon = Inbox, title = 'Nothing here yet', text }) {
  return (
    <div className="p-empty">
      <Icon size={34} />
      <strong>{title}</strong>
      {text && <p>{text}</p>}
    </div>
  );
}

export const Loading = ({ text = 'Loading…' }) => (
  <div className="p-loading"><Loader2 size={22} className="spin" /> {text}</div>
);

export const ErrorNote = ({ error }) => error ? <div className="p-error"><AlertCircle size={18} /> {error}</div> : null;

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="p-tabs" role="tablist">
      {tabs.map((t) => {
        const v = typeof t === 'string' ? t : t.value;
        const l = typeof t === 'string' ? t : t.label;
        return (
          <button key={v} role="tab" aria-selected={value === v} className={value === v ? 'is-active' : ''} onClick={() => onChange(v)}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Progress({ value, color = 'blue', label }) {
  return (
    <div className="p-progress" aria-label={label}>
      <span className={`bg-${color}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Donut({ value, size = 120, color = '#2563eb', label }) {
  return (
    <div className="p-donut" style={{ width: size, height: size, background: `conic-gradient(${color} ${value * 3.6}deg, #e8eefb 0deg)` }}>
      <div><strong>{value}%</strong>{label && <small>{label}</small>}</div>
    </div>
  );
}

/** Bar chart (single blue for magnitude; named colours are ignored on purpose). */
export function Bars({ data, ...rest }) {
  return <BarChart {...rest} data={data.map((d) => ({ ...d, color: d.color?.startsWith?.('#') ? d.color : undefined }))} />;
}
