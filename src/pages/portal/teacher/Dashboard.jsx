import { Bell, CalendarCheck, CalendarDays, CheckCircle2, ClipboardCheck, FileSpreadsheet, ListChecks, Megaphone, MessageSquare, NotebookPen, School, TrendingUp, Users } from 'lucide-react';
import { ActivityFeed } from '../../../components/portal/charts';
import { Bars, Card, Empty, Loading, Progress, Stat } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { useNotificationFeed } from '../../../hooks/useNotifications';
import { fmtDate, timeAgo, todayISO } from '../../../lib/format';
import { TodayLessons } from '../common/Timetable';

// ---------------- home (organised & productive) ----------------
export function TeacherHome() {
  const { me, lookups, go } = usePortal();
  const t = me.profile || {};
  const classes = useMyClasses();
  const today = todayISO();
  const weekday = ![0, 6].includes(new Date().getDay());
  const { data: students } = useApi('/r/students');
  const { data: subs } = useApi('/r/submissions');
  const { data: tasks } = useApi(`/r/tasks?teacher_id=${t.id}`);
  const { data: todayAtt } = useApi(`/r/attendance?date=${today}`);
  const { data: results } = useApi('/r/results');
  const { data: exams } = useApi('/r/exams');
  const { data: messages } = useApi('/r/messages');
  const { data: lessons } = useApi(`/r/timetable?teacher_id=${t.id}&day=${new Date().toLocaleDateString('en-GB', { weekday: 'long' })}`);
  const feed = useNotificationFeed(7);

  const myTaskIds = new Set((tasks || []).map((x) => x.id));
  const toReview = (subs || []).filter((s) => myTaskIds.has(s.task_id) && s.status === 'Submitted');
  const drafts = (tasks || []).filter((x) => !x.published);
  const homeroom = classes.filter((c) => (me.homeroomIds || []).includes(c.id));
  const registerClasses = homeroom.length ? homeroom : classes;
  const notTaken = todayAtt ? registerClasses.filter((c) => !todayAtt.some((a) => a.class_id === c.id)) : [];
  const unreadMsgs = (messages || []).filter((m) => m.to_user === me.user.id && !m.is_read);
  const soon = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const myExams = (exams || []).filter((e) => e.date >= today && e.date <= soon && me.pairs.some((p) => p.class_id === e.class_id && p.subject_id === e.subject_id));
  const loaded = students && subs && tasks && todayAtt && messages && exams;

  const todos = [
    ...(weekday ? registerClasses.map((c) => ({ key: `reg${c.id}`, done: !notTaken.includes(c), title: `Take the register for ${c.name}`, sub: notTaken.includes(c) ? 'Not taken yet today' : 'Done for today', go: 'attendance', icon: CalendarCheck })) : []),
    { key: 'mark', done: toReview.length === 0, title: toReview.length ? `Mark ${toReview.length} submission${toReview.length > 1 ? 's' : ''}` : 'All submissions marked', sub: 'Review submitted work', go: 'submissions', icon: ClipboardCheck },
    { key: 'drafts', done: drafts.length === 0, title: drafts.length ? `Publish ${drafts.length} draft task${drafts.length > 1 ? 's' : ''}` : 'No drafts waiting', sub: 'Exercises & assignments', go: 'tasks', icon: NotebookPen },
    { key: 'msgs', done: unreadMsgs.length === 0, title: unreadMsgs.length ? `Reply to ${unreadMsgs.length} parent message${unreadMsgs.length > 1 ? 's' : ''}` : 'Inbox is clear', sub: 'Parent messages', go: 'messages', icon: MessageSquare },
    ...myExams.slice(0, 2).map((e) => ({ key: `ex${e.id}`, done: false, title: `${lookups.subjectMap[e.subject_id]?.name} exam · ${lookups.classMap[e.class_id]?.name}`, sub: `${fmtDate(e.date, { weekday: 'short', year: undefined })} — prepare and record scores after`, go: 'gradebook', icon: FileSpreadsheet })),
  ];
  const open = todos.filter((x) => !x.done).length;

  // Average score per class (latest term, subjects this teacher teaches; all subjects for their own class)
  const termKeys = [...new Set((results || []).map((r) => `${r.year}|${r.term}`))].sort();
  const lastKey = termKeys[termKeys.length - 1];
  const perf = classes.map((c) => {
    const rows = (results || []).filter((r) => `${r.year}|${r.term}` === lastKey && r.class_id === c.id
      && ((me.homeroomIds || []).includes(c.id) || me.pairs.some((p) => p.class_id === c.id && p.subject_id === r.subject_id)));
    const v = rows.length ? Math.round((rows.reduce((a, r) => a + r.total, 0) / rows.length) * 10) / 10 : null;
    return { label: c.name, value: v };
  }).filter((x) => x.value != null);

  const recentTasks = (tasks || []).filter((x) => x.published).slice(0, 5).map((x) => {
    const size = (students || []).filter((s) => s.class_id === x.class_id).length;
    const n = (subs || []).filter((s) => s.task_id === x.id).length;
    return { ...x, size, n };
  });
  const hour = new Date().getHours();

  return (
    <>
      <section className="dhero dhero--teacher">
        <div className="dhero__main">
          <span className="dhero__chip"><CalendarDays size={14} /> {fmtDate(today, { weekday: 'long' })}</span>
          <h1>{hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, {t.title} {me.user.name.split(' ').slice(-1)}</h1>
          <p>{lessons ? `${lessons.length} lesson${lessons.length === 1 ? '' : 's'} today` : '…'} · {loaded ? `${open} item${open === 1 ? '' : 's'} on your to-do list` : '…'} · {t.role_title}</p>
        </div>
        <div className="quick">
          {[['attendance', 'Take register', CalendarCheck], ['tasks', 'Set homework', NotebookPen], ['gradebook', 'Record scores', FileSpreadsheet], ['announcements', 'Announce', Megaphone]].map(([id, label, I]) => (
            <button key={id} onClick={() => go(id)}><span><I size={18} /></span>{label}</button>
          ))}
        </div>
      </section>

      <div className="p-stats p-stats--4">
        <Stat icon={School} color="indigo" label="My classes" value={classes.length} hint={classes.map((c) => c.name).join(', ')} onClick={() => go('classes')} />
        <Stat icon={Users} color="blue" label="My students" value={students ? students.length : '…'} hint={`${homeroom.length ? `Class teacher of ${homeroom.map((c) => c.name).join(', ')}` : 'Subject teacher'}`} onClick={() => go('students')} />
        <Stat icon={ClipboardCheck} color="orange" label="Work to mark" value={subs && tasks ? toReview.length : '…'} hint="Submitted, not graded" onClick={() => go('submissions')} />
        <Stat icon={NotebookPen} color="teal" label="Tasks set" value={tasks ? tasks.length : '…'} hint={`${drafts.length} draft${drafts.length === 1 ? '' : 's'}`} onClick={() => go('tasks')} />
      </div>

      <div className="dash dash--3">
        <Card title="Today’s agenda" icon={CalendarDays} actions={<button className="p-link" onClick={() => go('timetable')}>Week</button>}>
          <TodayLessons teacherId={t.id} />
        </Card>
        <Card title="To-do list" icon={ListChecks} actions={loaded && <span className="p-chip">{open} open</span>}>
          {!loaded ? <Loading /> : (
            <ul className="todo">
              {todos.map((x) => (
                <li key={x.key} className={x.done ? 'is-done' : ''}>
                  <span className="todo__check">{x.done ? <CheckCircle2 size={18} /> : <x.icon size={16} />}</span>
                  <span className="todo__text"><strong>{x.title}</strong><small>{x.sub}</small></span>
                  {!x.done && <button className="p-btn p-btn--soft p-btn--xs" onClick={() => go(x.go)}>Open</button>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent activity" icon={Bell} actions={<button className="p-link" onClick={() => go('notifications')}>All</button>}>
          <ActivityFeed items={feed} timeAgo={timeAgo} onOpen={(it) => go(it.link)} empty="No new activity" />
        </Card>
      </div>

      <div className="dash dash--2">
        <Card title="Class performance" icon={TrendingUp} actions={lastKey && <span className="p-chip">{lastKey.split('|').reverse().join(' ')}</span>}>
          {!results ? <Loading /> : perf.length ? <Bars label="Average score by class" data={perf} suffix="%" max={100} onBarClick={() => go('gradebook')} /> : <Empty title="No results recorded yet" />}
        </Card>
        <Card title="Submission progress" icon={ClipboardCheck} actions={<button className="p-link" onClick={() => go('submissions')}>Review</button>}>
          {!loaded ? <Loading /> : !recentTasks.length ? <Empty title="No published tasks yet" /> : (
            <ul className="progress-list">
              {recentTasks.map((x) => (
                <li key={x.id}>
                  <div><strong>{x.title}</strong><small>{lookups.classMap[x.class_id]?.name} · {x.type}{x.due_date ? ` · due ${fmtDate(x.due_date, { year: undefined })}` : ''}</small></div>
                  <div className="progress-list__bar"><Progress value={x.size ? (x.n / x.size) * 100 : 0} /><span>{x.n}/{x.size}</span></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
