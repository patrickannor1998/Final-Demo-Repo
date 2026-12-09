import { CalendarCheck, CalendarDays } from 'lucide-react';
import { Card, Empty, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { fmtDay, todayISO } from '../../../lib/format';

// ---------------- exams ----------------
export function ExamsView({ classId, embedded }) {
  const { lookups } = usePortal();
  const { data, loading } = useApi(classId ? `/r/exams?class_id=${classId}` : null);
  const upcoming = (data || []).filter((e) => e.date >= todayISO());
  const content = loading ? <Loading /> : !upcoming.length ? <Empty icon={CalendarDays} title="No upcoming examinations" /> : (
    <div className="p-table-scroll">
      <table className="p-table">
        <thead><tr><th>Date</th><th>Time</th><th>Subject</th><th>Examination</th><th>Venue</th></tr></thead>
        <tbody>
          {upcoming.map((e) => {
            const s = lookups.subjectMap[e.subject_id];
            return (
              <tr key={e.id}>
                <td data-label="Date"><strong>{fmtDay(e.date)}</strong></td>
                <td data-label="Time">{e.start_time} – {e.end_time}</td>
                <td data-label="Subject"><span className={`subject-chip tint-${s?.color}`}>{s?.name}</span></td>
                <td data-label="Examination">{e.title}<br /><small className="muted">{e.term}</small></td>
                <td data-label="Venue">{e.venue}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  if (embedded) {
    if (loading || !upcoming.length) return content;
    return (
      <ul className="exam-mini">
        {upcoming.slice(0, 4).map((e) => {
          const s = lookups.subjectMap[e.subject_id];
          const d = new Date(`${e.date}T00:00:00`);
          return (
            <li key={e.id}>
              <span className="date-tile"><small>{d.toLocaleDateString('en-GB', { month: 'short' })}</small><strong>{d.getDate()}</strong></span>
              <span><strong>{s?.name || e.title}</strong><small>{d.toLocaleDateString('en-GB', { weekday: 'short' })} · {e.start_time} – {e.end_time}{e.venue ? ` · ${e.venue}` : ''}</small></span>
            </li>
          );
        })}
        {upcoming.length > 4 && <li className="exam-mini__more">+{upcoming.length - 4} more papers</li>}
      </ul>
    );
  }
  return (
    <>
      <PageHeader title="Examination timetable" subtitle={lookups.classMap[classId]?.name} icon={CalendarCheck} />
      <Card pad>{content}</Card>
    </>
  );
}
