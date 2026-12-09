import { CalendarDays, Coffee } from 'lucide-react';
import { Badge, Card, Empty, ErrorNote, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { DAYS } from '../../../lib/format';

// ---------------- timetable ----------------
export function TimetableGrid({ rows, mode = 'class' }) {
  const { lookups } = usePortal();
  const periods = [...new Set(rows.map((r) => r.period))].sort((a, b) => a - b);
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long' });
  if (!rows.length) return <Empty icon={CalendarDays} title="No timetable yet" text="The timetable will appear here once it is published." />;
  return (
    <div className="tt-scroll">
      <table className="tt">
        <thead>
          <tr>
            <th>Day</th>
            {periods.map((p) => {
              const r = rows.find((x) => x.period === p);
              return <th key={p}>P{p}<small>{r?.start_time}–{r?.end_time}</small></th>;
            })}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d) => (
            <tr key={d} className={d === today ? 'is-today' : ''}>
              <th>{d.slice(0, 3)}{d === today && <small>Today</small>}</th>
              {periods.map((p) => {
                const cell = rows.filter((x) => x.day === d && x.period === p);
                return (
                  <td key={p}>
                    {cell.map((c) => {
                      const s = lookups.subjectMap[c.subject_id];
                      const t = lookups.teacherMap[c.teacher_id];
                      return (
                        <span key={c.id} className={`tt__cell tint-${s?.color || 'blue'}`}>
                          <strong>{s?.name || '—'}</strong>
                          <small>{mode === 'teacher' ? lookups.classMap[c.class_id]?.name : t ? `${t.title} ${t.name.split(' ').slice(-1)}` : ''}</small>
                        </span>
                      );
                    })}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted p-note">Break: 10:15 – 10:45 · Lunch: 12:15 – 1:00</p>
    </div>
  );
}

export function TimetableView({ classId, teacherId, title = 'Weekly timetable' }) {
  const { lookups } = usePortal();
  const path = teacherId ? `/r/timetable?teacher_id=${teacherId}` : classId ? `/r/timetable?class_id=${classId}` : null;
  const { data, loading, error } = useApi(path);
  return (
    <>
      <PageHeader title={title} subtitle={teacherId ? 'Your lessons for the week' : lookups.classMap[classId]?.name} icon={CalendarDays} />
      <Card pad>
        <ErrorNote error={error} />
        {loading ? <Loading /> : <TimetableGrid rows={data || []} mode={teacherId ? 'teacher' : 'class'} />}
      </Card>
    </>
  );
}

export function TodayLessons({ classId, teacherId }) {
  const { lookups } = usePortal();
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long' });
  const { data } = useApi(teacherId ? `/r/timetable?teacher_id=${teacherId}&day=${today}` : classId ? `/r/timetable?class_id=${classId}&day=${today}` : null);
  if (!DAYS.includes(today)) return <Empty icon={Coffee} title="No lessons today" text="Enjoy your weekend!" />;
  if (!data) return <Loading />;
  const now = new Date().toTimeString().slice(0, 5);
  return (
    <ul className="lesson-list">
      {data.map((l) => {
        const s = lookups.subjectMap[l.subject_id];
        const live = l.start_time <= now && now < l.end_time;
        return (
          <li key={l.id} className={live ? 'is-live' : l.end_time <= now ? 'is-done' : ''}>
            <span className="lesson-list__time">{l.start_time}</span>
            <span className={`lesson-list__bar bg-${s?.color}`} />
            <span><strong>{s?.name}</strong><small>{teacherId ? lookups.classMap[l.class_id]?.name : lookups.teacherMap[l.teacher_id]?.name}</small></span>
            {live && <Badge color="green">Now</Badge>}
          </li>
        );
      })}
    </ul>
  );
}
