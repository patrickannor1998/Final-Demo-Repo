import { Shapes } from 'lucide-react';
import { Avatar, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';

export function SubjectsView() {
  const { me, lookups } = usePortal();
  const classId = me.profile?.class_id;
  const { data, loading } = useApi(classId ? `/r/assignments?class_id=${classId}` : null);
  return (
    <>
      <PageHeader title="My subjects" subtitle={`Subjects you study in ${lookups.classMap[classId]?.name || 'your class'}`} icon={Shapes} />
      {loading ? <Loading /> : (
        <div className="subject-tiles">
          {(data || []).map((a) => {
            const s = lookups.subjectMap[a.subject_id];
            const t = lookups.teacherMap[a.teacher_id];
            return (
              <article key={a.id} className={`subject-tile tint-${s?.color}`}>
                <span className={`subject-tile__code bg-${s?.color}`}>{s?.code}</span>
                <h3>{s?.name}</h3>
                <p><Avatar name={t?.name} src={t?.photo} size={28} color={s?.color} /> {t ? `${t.title} ${t.name}` : 'Teacher to be assigned'}</p>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
