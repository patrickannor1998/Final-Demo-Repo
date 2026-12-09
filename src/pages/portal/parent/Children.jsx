import { LayoutDashboard, Users } from 'lucide-react';
import { Avatar, Badge, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { fmtDate } from '../../../lib/format';
import { first, NoChild } from './helpers';

// ---------------- children ----------------
export function ChildrenView() {
  const { children, child, setChildId, lookups, go } = usePortal();
  return (
    <>
      <PageHeader title="My children" subtitle="Choose a child to see their school information." icon={Users} />
      {!children.length ? <NoChild /> : (
        <div className="kid-grid">
          {children.map((c) => {
            const cls = lookups.classMap[c.class_id];
            const t = cls && lookups.teacherMap[cls.class_teacher_id];
            const active = c.id === child?.id;
            return (
              <article key={c.id} className={`kid-card ${active ? 'is-active' : ''}`}>
                <Avatar name={c.name} src={c.photo} size={84} color="teal" />
                <h2>{c.name}</h2>
                <Badge color="blue">{cls?.name}</Badge>
                <dl className="p-mini">
                  <div><dt>Student ID</dt><dd>{c.student_no}</dd></div>
                  <div><dt>Date of birth</dt><dd>{fmtDate(c.dob)}</dd></div>
                  <div><dt>Gender</dt><dd>{c.gender}</dd></div>
                  <div><dt>House</dt><dd>{c.house || '—'}</dd></div>
                  <div><dt>Class teacher</dt><dd>{t ? `${t.title} ${t.name}` : '—'}</dd></div>
                  <div><dt>Admitted</dt><dd>{fmtDate(c.admission_date)}</dd></div>
                  {c.medical_notes && <div><dt>Medical notes</dt><dd>{c.medical_notes}</dd></div>}
                </dl>
                {active ? (
                  <button className="p-btn p-btn--primary p-btn--block" onClick={() => go('home')}><LayoutDashboard size={16} /> Open dashboard</button>
                ) : (
                  <button className="p-btn p-btn--soft p-btn--block" onClick={() => setChildId(c.id)}>View {first(c.name)}’s information</button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
