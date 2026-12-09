import { Clock, MapPin, Trophy } from 'lucide-react';
import { Badge, Card, Empty, Loading, PageHeader } from '../../../components/portal/ui';
import { useApi } from '../../../hooks/useApi';
import { fmtDate, todayISO } from '../../../lib/format';

export function ActivitiesView() {
  const { data, loading } = useApi('/r/activities');
  const today = todayISO();
  const upcoming = (data || []).filter((a) => a.date >= today);
  const past = (data || []).filter((a) => a.date < today).reverse();
  return (
    <>
      <PageHeader title="School activities" subtitle="Sports, culture, academic and community events." icon={Trophy} />
      {loading ? <Loading /> : (
        <>
          <div className="activity-grid">
            {upcoming.map((a) => (
              <article key={a.id} className="activity-tile">
                <div className={`activity-tile__date bg-${a.color}`}>
                  <strong>{new Date(`${a.date}T12:00`).getDate()}</strong>
                  <small>{new Date(`${a.date}T12:00`).toLocaleDateString('en-GB', { month: 'short' })}</small>
                </div>
                <div>
                  <Badge color={a.color}>{a.category || 'Event'}</Badge>
                  <h3>{a.title}</h3>
                  <p>{a.description}</p>
                  <span><Clock size={14} /> {a.time}</span>
                  <span><MapPin size={14} /> {a.place}</span>
                </div>
              </article>
            ))}
            {!upcoming.length && <Card><Empty icon={Trophy} title="No upcoming activities" /></Card>}
          </div>
          {past.length > 0 && (
            <Card title="Past activities" icon={Clock}>
              <ul className="simple-list">{past.map((a) => <li key={a.id}><strong>{a.title}</strong><span>{fmtDate(a.date)} · {a.place}</span></li>)}</ul>
            </Card>
          )}
        </>
      )}
    </>
  );
}
