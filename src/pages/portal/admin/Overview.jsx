import { Activity, Award, Bell, CalendarCheck, CalendarDays, ClipboardList, Globe, Image, KeyRound, Layers, LayoutGrid, Megaphone, MessageCircle, MessageSquare, Send, Settings, ShieldCheck, TrendingUp, UserCheck, UserPlus, Users, Utensils } from 'lucide-react';
import { ActivityFeed, AreaChart, BLUE_RAMP, CountUp, DonutChart } from '../../../components/portal/charts';
import { Avatar, Bars, Card, Empty, ErrorNote, Loading, Stat, StatusBadge } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useUnread } from '../../../hooks/useNotifications';
import { average } from '../../../lib/academics';
import { fmtDate, timeAgo, todayISO } from '../../../lib/format';
import { short } from './helpers';

export function AdminHome() {
  const { go, me } = usePortal();
  const { data: s, error } = useApi('/admin/stats');
  const { data: feed } = useApi('/admin/activity');
  const unread = useUnread();
  // quick actions only for the areas this administrator may use (the server checks again)
  const can = (area) => me.user.permissions.includes('all') || me.user.permissions.includes(area);
  if (error) return <ErrorNote error={error} />;
  if (!s) return <Loading />;
  const avgScore = average(s.classPerformance.map((c) => c.average).filter((v) => v != null));
  const trend = s.attendanceTrend.map((d) => d.rate);
  const prevRate = trend.length > 1 ? trend[trend.length - 2] : null;
  const rateDelta = prevRate != null ? s.attendance.rate - prevRate : null;
  const gradeTotal = s.grades.reduce((a, g) => a + g.n, 0);
  const passRate = gradeTotal ? Math.round((s.grades.filter((g) => g.grade !== 'F').reduce((a, g) => a + g.n, 0) / gradeTotal) * 100) : 0;
  const girls = s.gender.find((g) => g.gender === 'Female')?.n || 0;
  const boys = s.gender.find((g) => g.gender === 'Male')?.n || 0;

  return (
    <>
      <section className="dhero dhero--admin">
        <div className="dhero__main">
          <span className="dhero__chip"><ShieldCheck size={14} /> {me.settings.current_term} · {me.settings.academic_year}</span>
          <h1>School command centre</h1>
          <p>{fmtDate(todayISO(), { weekday: 'long' })} · Live overview of {me.settings.school_name}</p>
          <div className="dhero__actions">
            {can('students') && <button className="p-btn p-btn--white" onClick={() => go('students')}><UserPlus size={16} /> Add student</button>}
            {can('communication') && <button className="p-btn p-btn--light" onClick={() => go('notices')}><Megaphone size={16} /> Post notice</button>}
            {can('communication') && <button className="p-btn p-btn--light" onClick={() => go('broadcast')}><Send size={16} /> Send alert</button>}
          </div>
        </div>
        <div className="kpis">
          <div><small>Students</small><strong><CountUp value={s.students} /></strong><span>{girls} girls · {boys} boys</span></div>
          <div><small>Attendance</small><strong><CountUp value={s.attendance.rate} suffix="%" /></strong><span>{s.attendance.date ? `${s.attendance.present}/${s.attendance.total} on ${fmtDate(s.attendance.date, { day: 'numeric', month: 'short', year: undefined })}` : 'No records'}</span></div>
          <div><small>Average score</small><strong><CountUp value={avgScore ?? 0} suffix="%" /></strong><span>{s.resultsTerm}</span></div>
          <div><small>Pass rate</small><strong><CountUp value={passRate} suffix="%" /></strong><span>Scored 40% or more</span></div>
        </div>
      </section>

      <div className="p-stats p-stats--4">
        <Stat icon={UserCheck} color="indigo" label="Teachers" value={s.teachers} hint={`${s.classes} classes · ${s.subjects} subjects`} onClick={() => go('teachers')} />
        <Stat icon={Users} color="teal" label="Parents" value={s.parents} hint="Registered guardians" onClick={() => go('parents')} />
        <Stat icon={CalendarCheck} color="green" label="Attendance today" value={`${s.attendance.rate}%`} trend={trend} delta={rateDelta != null ? `${rateDelta >= 0 ? '▲' : '▼'} ${Math.abs(rateDelta)}` : null} deltaGood={rateDelta != null ? rateDelta >= 0 : undefined} onClick={() => go('attendance')} />
        <Stat icon={ClipboardList} color="blue" label="Active tasks" value={s.activeTasks} hint={`${s.submissionsPending} submissions to mark`} onClick={() => go('tasks')} />
        <Stat icon={UserPlus} color="purple" label="Pending admissions" value={s.pendingAdmissions} hint="Awaiting review" onClick={() => go('admissions')} />
        <Stat icon={MessageCircle} color="orange" label="New feedback" value={s.newFeedback} hint="From parents & visitors" onClick={() => go('feedback')} />
        <Stat icon={MessageSquare} color="indigo" label="Unread messages" value={s.unreadMessages} hint="Across all portals" onClick={() => go('messages')} />
        <Stat icon={Bell} color="red" label="Your alerts" value={unread} hint="Unread notifications" onClick={() => go('notifications')} />
      </div>

      <div className="dash dash--wide">
        <Card title="Attendance trend" icon={Activity} actions={<span className="p-chip">Last {s.attendanceTrend.length} school days</span>}>
          <AreaChart label="Attendance rate" suffix="%" min={Math.max(0, Math.min(80, ...trend) - 5)} max={100}
            data={s.attendanceTrend.map((d) => ({ label: fmtDate(d.date, { day: 'numeric', month: 'short', year: undefined }), value: d.rate }))} />
        </Card>
        <Card title="Grade distribution" icon={Award} actions={<span className="p-chip">{s.resultsTerm}</span>}>
          <DonutChart label="Grades" center={gradeTotal} sub="subject results" segments={['A', 'B', 'C', 'D', 'E', 'F'].map((g, i) => ({ label: `Grade ${g}`, value: s.grades.find((x) => x.grade === g)?.n || 0, color: BLUE_RAMP[i] }))} />
        </Card>
      </div>

      <div className="dash dash--2">
        <Card title={`Average score by class · ${s.resultsTerm} ${s.resultsYear}`} icon={TrendingUp} actions={<button className="p-link" onClick={() => go('performance')}>Details</button>}>
          <Bars label="Average score by class" suffix="%" max={100} data={s.classPerformance.map((c) => ({ label: short(c.name), full: c.name, value: c.average }))} onBarClick={() => go('performance')} />
        </Card>
        <Card title="Enrolment by class" icon={Users} actions={<button className="p-link" onClick={() => go('students')}>Students</button>}>
          <Bars label="Pupils per class" data={s.enrolment.map((c) => ({ label: short(c.name), full: c.name, value: c.n }))} />
        </Card>
      </div>

      <div className="dash dash--wide-r">
        <Card title="Recent activity" icon={Activity}>
          <ActivityFeed items={feed?.slice(0, 8)} timeAgo={timeAgo} onOpen={(it) => go(it.link)} />
        </Card>
        <div className="stack">
          <Card title="Latest admission applications" icon={UserPlus} pad={false} actions={<button className="p-link" onClick={() => go('admissions')}>All</button>}>
            {!s.recentAdmissions.length ? <Empty title="No enquiries" /> : (
              <div className="p-table-scroll">
                <table className="p-table p-table--compact">
                  <thead><tr><th>Child</th><th>Programme</th><th>Parent</th><th>Status</th><th>Received</th></tr></thead>
                  <tbody>
                    {s.recentAdmissions.map((a) => (
                      <tr key={a.id} className="is-clickable" onClick={() => go('admissions')}>
                        <td data-label="Child"><span className="cell-person"><Avatar name={a.child_name} size={30} color="teal" /> <strong>{a.child_name}</strong></span></td>
                        <td data-label="Programme">{a.programme}</td>
                        <td data-label="Parent">{a.parent_name}</td>
                        <td data-label="Status"><StatusBadge status={a.status} /></td>
                        <td data-label="Received">{timeAgo(a.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card title="Latest parent feedback" icon={MessageCircle} actions={<button className="p-link" onClick={() => go('feedback')}>All</button>}>
            <ul className="task-mini">
              {s.recentFeedback.map((f) => (
                <li key={f.id}>
                  <span className={`subject-dot bg-${(f.type || 'General') === 'Meal' ? 'orange' : f.type === 'Contact' ? 'teal' : 'blue'}`}>{(f.type || 'Gen').slice(0, 3).toUpperCase()}</span>
                  <span><strong>{f.subject || `${f.type} feedback`}</strong><small>{f.rating ? `${f.rating}/5 · ` : ''}{timeAgo(f.created_at)} · {f.message.slice(0, 60)}</small></span>
                  <StatusBadge status={f.status} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card title="Quick links" icon={LayoutGrid}>
        <div className="quick-links quick-links--wide">
          {[['timetable', 'Timetables', CalendarDays], ['meals', 'Daily meals', Utensils], ['results', 'Exam results', Award], ['assignments', 'Teacher assignments', Layers], ['website', 'Website content', Globe], ['users', 'User accounts', KeyRound], ['gallery', 'Gallery', Image], ['settings', 'Settings', Settings]].map(([id, label, I]) => (
            <button key={id} onClick={() => go(id)}><I size={20} /> {label}</button>
          ))}
        </div>
      </Card>
    </>
  );
}
