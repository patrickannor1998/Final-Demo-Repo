import { BookOpen, Mail, Phone, School } from 'lucide-react';
import { Avatar, Card, Empty, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { telHref } from '../../../lib/format';

// ---------------- class info ----------------
export function ClassInfoView({ classId, title = 'Class & teachers' }) {
  const { lookups } = usePortal();
  const cls = lookups.classMap[classId];
  const { data: assigns, loading } = useApi(classId ? `/r/assignments?class_id=${classId}` : null);
  const teacher = cls && lookups.teacherMap[cls.class_teacher_id];
  if (!cls) return <Empty title="No class assigned yet" />;
  const programme = lookups.programmes.find((p) => p.id === cls.programme_id);
  return (
    <>
      <PageHeader title={title} subtitle={`${cls.name} · ${programme?.name || ''}`} icon={School} />
      <div className="p-grid p-grid--2">
        <Card title="Class information" icon={School}>
          <div className="class-hero">
            <span className="class-hero__badge">{cls.name}</span>
            <div>
              <strong>{programme?.name}</strong>
              <small>{programme?.levels} · {cls.room}</small>
            </div>
          </div>
          {teacher && (
            <div className="person-card">
              <Avatar name={teacher.name} src={teacher.photo} size={56} color="orange" />
              <div>
                <small>Class teacher</small>
                <strong>{teacher.title} {teacher.name}</strong>
                <span>{teacher.qualification}</span>
                <div className="person-card__links">
                  {teacher.phone && <a href={telHref(teacher.phone)}><Phone size={14} /> {teacher.phone}</a>}
                  {teacher.email && <a href={`mailto:${teacher.email}`}><Mail size={14} /> {teacher.email}</a>}
                </div>
              </div>
            </div>
          )}
        </Card>
        <Card title="Subjects & subject teachers" icon={BookOpen}>
          {loading ? <Loading /> : (
            <ul className="subject-list">
              {(assigns || []).map((a) => {
                const s = lookups.subjectMap[a.subject_id];
                const t = lookups.teacherMap[a.teacher_id];
                return (
                  <li key={a.id}>
                    <span className={`subject-dot bg-${s?.color}`}>{s?.code}</span>
                    <span><strong>{s?.name}</strong><small>{t ? `${t.title} ${t.name}` : '—'}</small></span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
