import { useState } from 'react';
import { School, Users } from 'lucide-react';
import { DataTable } from '../../../components/portal/DataTable';
import { Modal } from '../../../components/portal/Modal';
import { Avatar, Badge, Card, Loading, PageHeader } from '../../../components/portal/ui';
import { usePortal } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { attendanceSummary } from '../../../lib/academics';
import { fmtDate } from '../../../lib/format';

// ---------------- classes & subjects ----------------
export function ClassesView() {
  const { me, lookups, go } = usePortal();
  const classes = useMyClasses();
  const { data: students } = useApi('/r/students');
  return (
    <>
      <PageHeader title="My classes & subjects" subtitle="The classes and subjects assigned to you by the school." icon={School} />
      <div className="class-grid">
        {classes.map((c) => {
          const subs = me.pairs.filter((p) => p.class_id === c.id).map((p) => lookups.subjectMap[p.subject_id]);
          const home = (me.homeroomIds || []).includes(c.id);
          const count = (students || []).filter((s) => s.class_id === c.id).length;
          return (
            <article key={c.id} className="class-card">
              <header>
                <span className="class-card__name">{c.name}</span>
                {home && <Badge color="orange">Class teacher</Badge>}
              </header>
              <p className="muted">{lookups.programmes.find((p) => p.id === c.programme_id)?.name} · {c.room}</p>
              <div className="class-card__count"><Users size={16} /> {students ? count : '…'} students</div>
              <div className="chip-row">
                {subs.map((s) => <span key={s.id} className={`subject-chip tint-${s.color}`}>{s.name}</span>)}
                {!subs.length && <span className="muted">Class teacher only</span>}
              </div>
              <footer>
                <button className="p-btn p-btn--soft p-btn--sm" onClick={() => go('students')}>Students</button>
                <button className="p-btn p-btn--soft p-btn--sm" onClick={() => go('attendance')}>Attendance</button>
                <button className="p-btn p-btn--soft p-btn--sm" onClick={() => go('gradebook')}>Scores</button>
              </footer>
            </article>
          );
        })}
      </div>
    </>
  );
}

// ---------------- students ----------------
export function StudentsList({ title = 'My students', subtitle = 'Students in the classes you teach.' }) {
  const { lookups } = usePortal();
  const classes = useMyClasses();
  const [classId, setClassId] = useState('');
  const { data, loading } = useApi('/r/students');
  const { data: parents } = useApi('/r/parents');
  const [open, setOpen] = useState(null);
  const rows = (data || []).filter((s) => !classId || s.class_id === Number(classId));
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} icon={Users} />
      <Card pad>
        {loading ? <Loading /> : (
          <DataTable
            rows={rows}
            onRowClick={setOpen}
            toolbar={(
              <select className="p-select" value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Class">
                <option value="">All my classes</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            columns={[
              { key: 'name', label: 'Student', render: (s) => <span className="cell-person"><Avatar name={s.name} src={s.photo} size={32} color="teal" /> <strong>{s.name}</strong></span>, text: (s) => s.name },
              { key: 'student_no', label: 'Student ID' },
              { key: 'class_id', label: 'Class', render: (s) => lookups.classMap[s.class_id]?.name, text: (s) => lookups.classMap[s.class_id]?.name },
              { key: 'gender', label: 'Gender' },
              { key: 'parent', label: 'Parent / guardian', render: (s) => (parents || []).find((p) => p.id === s.parent_id)?.name || '—', text: (s) => (parents || []).find((p) => p.id === s.parent_id)?.name },
              { key: 'phone', label: 'Parent phone', render: (s) => (parents || []).find((p) => p.id === s.parent_id)?.phone || '—' },
            ]}
          />
        )}
      </Card>
      {open && <StudentModal student={open} parent={(parents || []).find((p) => p.id === open.parent_id)} onClose={() => setOpen(null)} />}
    </>
  );
}

function StudentModal({ student, parent, onClose }) {
  const { lookups } = usePortal();
  const { data: att } = useApi(`/r/attendance?student_id=${student.id}`);
  const { data: res } = useApi(`/r/results?student_id=${student.id}`);
  const s = attendanceSummary(att || []);
  return (
    <Modal title={student.name} onClose={onClose} wide>
      <div className="student-modal">
        <Avatar name={student.name} src={student.photo} size={84} color="teal" />
        <dl className="p-details">
          <div><dt>Student ID</dt><dd>{student.student_no}</dd></div>
          <div><dt>Class</dt><dd>{lookups.classMap[student.class_id]?.name}</dd></div>
          <div><dt>Date of birth</dt><dd>{fmtDate(student.dob)}</dd></div>
          <div><dt>House</dt><dd>{student.house || '—'}</dd></div>
          <div><dt>Parent / guardian</dt><dd>{parent ? `${parent.title || ''} ${parent.name} (${parent.relationship || 'Parent'})` : '—'}</dd></div>
          <div><dt>Parent phone</dt><dd>{parent?.phone || '—'}</dd></div>
          <div><dt>Attendance</dt><dd>{att ? `${s.rate}% (${s.absent} absent, ${s.late} late)` : '…'}</dd></div>
          {student.medical_notes && <div><dt>Medical notes</dt><dd>{student.medical_notes}</dd></div>}
        </dl>
      </div>
      {res && res.length > 0 && (
        <>
          <h4 className="p-subhead">Latest results ({res[0].term} {res[0].year})</h4>
          <div className="chip-row">
            {res.filter((r) => r.term === res[0].term && r.year === res[0].year).map((r) => (
              <span key={r.id} className={`subject-chip tint-${lookups.subjectMap[r.subject_id]?.color}`}>{lookups.subjectMap[r.subject_id]?.code}: <strong>{r.total}</strong> ({r.grade})</span>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
