import { Award, Bell, CalendarCheck, CalendarDays, ClipboardList, FileText, Flame, Library, Medal, Megaphone, NotebookPen, Rocket, Shapes, Sparkles, Star, Trophy, Utensils } from 'lucide-react';
import { ActivityFeed, Ring } from '../../../components/portal/charts';
import { Avatar, Bars, Card, Empty, Loading } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useNotificationFeed } from '../../../hooks/useNotifications';
import { attendanceSummary, average, sortTerms, taskStatus } from '../../../lib/academics';
import { fmtDate, timeAgo, todayISO } from '../../../lib/format';
import { TodayMeals } from '../common/Meals';
import { NoticeList } from '../common/Notices';
import { TodayLessons } from '../common/Timetable';

const TILES = [
  { id: 'homework', label: 'Homework', icon: NotebookPen, color: 'orange' },
  { id: 'exercises', label: 'Class exercises', icon: FileText, color: 'blue' },
  { id: 'timetable', label: 'My timetable', icon: CalendarDays, color: 'teal' },
  { id: 'subjects', label: 'My subjects', icon: Shapes, color: 'purple' },
  { id: 'results', label: 'My results', icon: Award, color: 'green' },
  { id: 'exams', label: 'Exam timetable', icon: CalendarCheck, color: 'indigo' },
  { id: 'resources', label: 'Learning resources', icon: Library, color: 'red' },
  { id: 'activities', label: 'Activities', icon: Trophy, color: 'orange' },
];

export function StudentHome() {
  const { me, lookups, go } = usePortal();
  const p = me.profile || {};
  const cls = lookups.classMap[p.class_id];
  const { data: tasks } = useApi(p.class_id ? `/r/tasks?class_id=${p.class_id}` : null);
  const { data: subs } = useApi(`/r/submissions?student_id=${p.id}`);
  const { data: att } = useApi(`/r/attendance?student_id=${p.id}`);
  const { data: results } = useApi(`/r/results?student_id=${p.id}`);
  const { data: notices } = useApi('/r/notices?limit=5');
  const feed = useNotificationFeed(6);
  const subMap = Object.fromEntries((subs || []).map((s) => [s.task_id, s]));
  const statuses = (tasks || []).map((t) => taskStatus(t, subMap[t.id]));
  const todo = (tasks || []).filter((t, i) => ['Pending', 'Overdue'].includes(statuses[i]));
  const done = statuses.filter((s) => s === 'Submitted' || s === 'Graded').length;
  const total = (tasks || []).length;
  const overdue = statuses.filter((s) => s === 'Overdue').length;
  const rate = attendanceSummary(att || []).rate;
  const terms = sortTerms([...new Set((results || []).map((r) => `${r.term} ${r.year}`))]);
  const latestRows = (results || []).filter((r) => `${r.term} ${r.year}` === terms[terms.length - 1]);
  const avg = average(latestRows.map((r) => r.total));
  const best = [...latestRows].sort((a, b) => b.total - a.total)[0];
  const graded = (subs || []).filter((s) => s.status === 'Graded').length;
  const hour = new Date().getHours();
  const first = me.user.name.split(' ')[0];

  const badges = [
    { icon: Star, title: 'Attendance Star', text: '95% attendance or more', got: att && rate >= 95, color: 'orange' },
    { icon: Rocket, title: 'Homework Hero', text: 'No overdue homework', got: tasks && subs && overdue === 0, color: 'blue' },
    { icon: Medal, title: best ? `${lookups.subjectMap[best.subject_id]?.name} Champ` : 'Subject Champ', text: 'Score 80% or more in a subject', got: best && best.total >= 80, color: 'purple' },
    { icon: Flame, title: 'Busy Bee', text: 'Hand in 5 pieces of work', got: done >= 5, color: 'teal' },
  ];

  return (
    <>
      <section className="dhero dhero--student">
        <Avatar name={me.user.name} src={p.photo} size={88} color="orange" />
        <div className="dhero__main">
          <span className="dhero__chip"><Sparkles size={14} /> {fmtDate(todayISO(), { weekday: 'long' })}</span>
          <h1>{hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, {first}!</h1>
          <p>{cls?.name} · {todo.length ? `You have ${todo.length} task${todo.length > 1 ? 's' : ''} to finish. You can do it!` : 'You are all caught up. Brilliant work!'}</p>
          <div className="goal">
            <div className="goal__top"><strong>Work handed in</strong><span>{done} of {total}</span></div>
            <div className="goal__bar"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
          </div>
        </div>
        <div className="dhero__badges">
          {badges.map((b) => (
            <span key={b.title} className={`trophy trophy--${b.color} ${b.got ? 'is-got' : ''}`} title={`${b.title}: ${b.text}${b.got ? ' — earned!' : ' — keep going'}`}>
              <b.icon size={20} />
              <small>{b.title}</small>
            </span>
          ))}
        </div>
      </section>

      <div className="fun-tiles">
        {TILES.map((t) => {
          const I = t.icon;
          return (
            <button key={t.id} className={`fun-tile fun-tile--${t.color}`} onClick={() => go(t.id)}>
              <span className="fun-tile__icon"><I size={26} /></span>
              <strong>{t.label}</strong>
              {t.id === 'homework' && todo.length > 0 && <em>{todo.length}</em>}
            </button>
          );
        })}
      </div>

      <div className="dash dash--3">
        <Card title="My progress" icon={Trophy} accent="blue">
          <div className="rings">
            <div><Ring value={rate} color="#0aac23" sub="attendance" /></div>
            <div><Ring value={total ? (done / total) * 100 : 0} color="#2563eb" sub="work done" /></div>
            <div><Ring value={avg || 0} color="#6a4ce2" label={avg != null ? `${Math.round(avg)}%` : '—'} sub="average" /></div>
          </div>
          <p className="muted p-note">{graded} piece{graded === 1 ? '' : 's'} of work marked by your teachers.</p>
        </Card>
        <Card title="Today's lessons" icon={CalendarDays} accent="teal" actions={<button className="p-link" onClick={() => go('timetable')}>Full week</button>}>
          <TodayLessons classId={p.class_id} />
        </Card>
        <Card title="Work to do" icon={ClipboardList} accent="orange" actions={<button className="p-link" onClick={() => go('homework')}>See all</button>}>
          {!tasks ? <Loading /> : todo.length === 0 ? <Empty icon={Sparkles} title="All done!" text="No homework waiting for you." /> : (
            <ul className="task-mini">
              {todo.slice(0, 4).map((t) => {
                const s = lookups.subjectMap[t.subject_id];
                return (
                  <li key={t.id}>
                    <span className={`subject-dot bg-${s?.color}`}>{s?.code}</span>
                    <span><strong>{t.title}</strong><small>{t.type} · {t.due_date ? `due ${fmtDate(t.due_date, { weekday: 'short', year: undefined })}` : 'no due date'}</small></span>
                    <button className="p-btn p-btn--soft p-btn--xs" onClick={() => go(t.type === 'Class Exercise' ? 'exercises' : 'homework')}>Start</button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="dash dash--wide">
        <Card title="My scores" icon={Award} accent="purple" actions={<button className="p-link" onClick={() => go('results')}>My results</button>}>
          {latestRows.length ? (
            <Bars label="My score by subject" suffix="%" max={100} data={latestRows.map((r) => ({ label: lookups.subjectMap[r.subject_id]?.code, full: lookups.subjectMap[r.subject_id]?.name, value: r.total }))} />
          ) : <Empty icon={Award} title="No results yet" />}
        </Card>
        <Card title="What's for lunch?" icon={Utensils} accent="orange"><TodayMeals compact /></Card>
      </div>

      <div className="dash dash--2">
        <Card title="School notices" icon={Megaphone} accent="purple" actions={<button className="p-link" onClick={() => go('notices')}>All</button>}>
          {notices ? <NoticeList rows={notices.filter((n) => n.published)} limit={3} /> : <Loading />}
        </Card>
        <Card title="What's new" icon={Bell} accent="blue" actions={<button className="p-link" onClick={() => go('notifications')}>All</button>}>
          <ActivityFeed items={feed} timeAgo={timeAgo} onOpen={(it) => go(it.link)} empty="Nothing new yet" />
        </Card>
      </div>
    </>
  );
}
