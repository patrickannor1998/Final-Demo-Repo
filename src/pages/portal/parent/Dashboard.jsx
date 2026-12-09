import { Bell, CalendarCheck, CalendarDays, CheckCircle2, ClipboardList, Megaphone, MessageSquare, NotebookPen, School, TrendingUp, Users, Utensils } from 'lucide-react';
import { ActivityFeed, DonutChart, STATUS } from '../../../components/portal/charts';
import { Avatar, Badge, Bars, Card, Empty, Loading, Stat, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useNotificationFeed, useUnread } from '../../../hooks/useNotifications';
import { attendanceSummary, average, sortTerms, taskStatus, weeklyRates } from '../../../lib/academics';
import { fmtDate, telHref, timeAgo, todayISO } from '../../../lib/format';
import { ExamsView } from '../common/Exams';
import { TodayMeals } from '../common/Meals';
import { NoticeList } from '../common/Notices';
import { first, NoChild } from './helpers';

// ---------------- dashboard (friendly) ----------------
export function ParentHome() {
  const { me, child, children, lookups, go, setChildId } = usePortal();
  const cls = child && lookups.classMap[child.class_id];
  const teacher = cls && lookups.teacherMap[cls.class_teacher_id];
  const { data: att } = useApi(child ? `/r/attendance?student_id=${child.id}` : null);
  const { data: tasks } = useApi(child ? `/r/tasks?class_id=${child.class_id}` : null);
  const { data: subs } = useApi(child ? `/r/submissions?student_id=${child.id}` : null);
  const { data: results } = useApi(child ? `/r/results?student_id=${child.id}` : null);
  const { data: notices } = useApi('/r/notices?limit=6');
  const { data: meals } = useApi(`/r/meals?date_from=${todayISO()}&date_to=${todayISO()}`);
  const feed = useNotificationFeed(7);
  const unread = useUnread();

  const s = attendanceSummary(att || []);
  const subMap = Object.fromEntries((subs || []).map((x) => [x.task_id, x]));
  const pending = (tasks || []).filter((t) => ['Pending', 'Overdue'].includes(taskStatus(t, subMap[t.id])));
  const terms = sortTerms([...new Set((results || []).map((r) => `${r.term} ${r.year}`))]);
  const latest = terms[terms.length - 1];
  const termAvg = (t) => average((results || []).filter((r) => `${r.term} ${r.year}` === t).map((r) => r.total));
  const avg = termAvg(latest);
  const prevAvg = termAvg(terms[terms.length - 2]);
  const delta = avg != null && prevAvg != null ? Math.round((avg - prevAvg) * 10) / 10 : null;
  const latestRows = (results || []).filter((r) => `${r.term} ${r.year}` === latest);
  const lunch = (meals || []).find((m) => m.meal_type === 'Lunch');
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = me.profile?.title ? `${me.profile.title} ${me.user.name.split(' ').slice(-1)}` : first(me.user.name);

  if (!child) return <NoChild />;
  return (
    <>
      <section className="dhero dhero--parent">
        <div className="dhero__main">
          <span className="dhero__chip"><CalendarDays size={14} /> {fmtDate(todayISO(), { weekday: 'long' })}</span>
          <h1>{greet}, {name}</h1>
          <p>Here is {first(child.name)}’s day at school, all in one friendly place.</p>
          <div className="dhero__actions">
            <button className="p-btn p-btn--white" onClick={() => go('messages')}><MessageSquare size={16} /> Message teacher</button>
            <button className="p-btn p-btn--light" onClick={() => go('meals')}><Utensils size={16} /> Meals & feedback</button>
          </div>
        </div>
        <div className="dhero__glance">
          <h2>Today for {first(child.name)}</h2>
          <ul>
            <li><span><Utensils size={16} /></span><div><small>Lunch</small><strong>{lunch ? lunch.menu : 'Menu not published yet'}</strong></div></li>
            <li><span><NotebookPen size={16} /></span><div><small>Homework due</small><strong>{tasks && subs ? (pending.length ? `${pending.length} piece${pending.length > 1 ? 's' : ''} of work` : 'All caught up') : '…'}</strong></div></li>
            <li><span><CalendarCheck size={16} /></span><div><small>Attendance this term</small><strong>{att ? `${s.rate}% present` : '…'}</strong></div></li>
          </ul>
        </div>
      </section>

      <div className="kid-strip" role="list" aria-label="Your children">
        {children.map((c) => (
          <button key={c.id} role="listitem" className={`kid-chip ${c.id === child.id ? 'is-active' : ''}`} onClick={() => setChildId(c.id)} aria-pressed={c.id === child.id}>
            <Avatar name={c.name} src={c.photo} size={44} color="teal" />
            <span><strong>{c.name}</strong><small>{lookups.classMap[c.class_id]?.name} · {c.student_no}</small></span>
            {c.id === child.id && <Badge color="blue">Viewing</Badge>}
          </button>
        ))}
        <button className="kid-chip kid-chip--add" onClick={() => go('children')}><Users size={18} /> <span><strong>All children</strong><small>Profiles & details</small></span></button>
      </div>

      <div className="p-stats p-stats--4">
        <Stat icon={CalendarCheck} color="teal" label="Attendance rate" value={att ? `${s.rate}%` : '…'} hint={`${s.absent} absent · ${s.late} late`} trend={weeklyRates(att)} onClick={() => go('attendance')} />
        <Stat icon={NotebookPen} color="orange" label="Homework to do" value={tasks && subs ? pending.length : '…'} hint={pending[0] ? `Next: ${pending[0].title}` : 'All caught up'} onClick={() => go('homework')} />
        <Stat icon={TrendingUp} color="blue" label="Latest average" value={avg != null ? `${avg}%` : '—'} hint={latest} delta={delta != null ? `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}` : null} deltaGood={delta != null ? delta >= 0 : undefined} onClick={() => go('performance')} />
        <Stat icon={Bell} color="purple" label="Unread alerts" value={unread} hint="Notifications" onClick={() => go('notifications')} />
      </div>

      <div className="dash dash--wide">
        <Card title={`${first(child.name)}’s scores by subject`} icon={TrendingUp} actions={<span className="p-chip">{latest || 'No results yet'}</span>}>
          {latestRows.length ? (
            <Bars label="Score by subject" suffix="%" max={100} data={latestRows.map((r) => ({ label: lookups.subjectMap[r.subject_id]?.code, full: lookups.subjectMap[r.subject_id]?.name, value: r.total }))} onBarClick={() => go('results')} />
          ) : <Empty icon={TrendingUp} title="No results yet" />}
        </Card>
        <Card title="Attendance this term" icon={CalendarCheck}>
          <DonutChart label="Attendance" center={`${s.rate}%`} sub="present" segments={[
            { label: 'Present', value: s.present, color: STATUS.good },
            { label: 'Late', value: s.late, color: STATUS.warning },
            { label: 'Absent', value: s.absent, color: STATUS.critical },
            { label: 'Excused', value: s.excused, color: STATUS.neutral },
          ]} />
        </Card>
      </div>

      <div className="dash dash--3">
        <Card title="Today’s meals" icon={Utensils} actions={<button className="p-link" onClick={() => go('meals')}>Weekly menu</button>}>
          <TodayMeals compact />
        </Card>
        <Card title="Homework & exercises due" icon={ClipboardList} actions={<button className="p-link" onClick={() => go('homework')}>View all</button>}>
          {!tasks ? <Loading /> : pending.length === 0 ? <Empty icon={CheckCircle2} title="Nothing outstanding" text={`${first(child.name)} is up to date.`} /> : (
            <ul className="task-mini">
              {pending.slice(0, 4).map((t) => {
                const sj = lookups.subjectMap[t.subject_id];
                return (
                  <li key={t.id}>
                    <span className={`subject-dot bg-${sj?.color}`}>{sj?.code}</span>
                    <span><strong>{t.title}</strong><small>{t.type} · {t.due_date ? `due ${fmtDate(t.due_date, { weekday: 'short', year: undefined })}` : 'no due date'}</small></span>
                    <StatusBadge status={taskStatus(t, subMap[t.id])} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card title="Recent activity" icon={Bell} actions={<button className="p-link" onClick={() => go('notifications')}>All</button>}>
          <ActivityFeed items={feed} timeAgo={timeAgo} onOpen={(it) => go(it.link)} empty="No new activity" />
        </Card>
      </div>

      <div className="dash dash--3">
        <Card title="Upcoming exams" icon={CalendarDays} actions={<button className="p-link" onClick={() => go('results')}>Timetable</button>}>
          <ExamsView classId={child.class_id} embedded />
        </Card>
        <Card title="Latest notices" icon={Megaphone} actions={<button className="p-link" onClick={() => go('notices')}>All notices</button>}>
          {notices ? <NoticeList rows={notices.filter((n) => n.published)} limit={3} /> : <Loading />}
        </Card>
        <Card title="Class teacher" icon={School}>
          {teacher ? (
            <div className="teacher-mini">
              <Avatar name={teacher.name} src={teacher.photo} size={72} color="indigo" />
              <strong>{teacher.title} {teacher.name}</strong>
              <small>{cls.name} · {teacher.qualification}</small>
              <div className="teacher-mini__actions">
                <button className="p-btn p-btn--primary p-btn--sm" onClick={() => go('messages')}><MessageSquare size={14} /> Message</button>
                {teacher.phone && <a className="p-btn p-btn--soft p-btn--sm" href={telHref(teacher.phone)}>Call</a>}
              </div>
            </div>
          ) : <Empty title="No class teacher assigned" />}
        </Card>
      </div>
    </>
  );
}
