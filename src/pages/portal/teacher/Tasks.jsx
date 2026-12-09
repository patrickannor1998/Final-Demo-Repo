import { NotebookPen } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { StatusBadge } from '../../../components/portal/ui';
import { opt, usePortal } from '../../../context/PortalContext';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { todayISO } from '../../../lib/format';
import { subjectsFor } from './helpers';

// ---------------- exercises / assignments ----------------
export const taskFields = (me, classes) => [
  { name: 'title', label: 'Title', required: true, full: true },
  { name: 'type', label: 'Type', type: 'select', required: true, options: ['Class Exercise', 'Homework', 'Assignment'] },
  { name: 'class_id', label: 'Class', type: 'select', required: true, options: opt(classes) },
  { name: 'subject_id', label: 'Subject', type: 'select', required: true, options: (l, v = {}) => opt(subjectsFor(me, l, v.class_id || (classes.length === 1 ? classes[0].id : null))), display: (r, l) => l.subjectMap[r.subject_id]?.name },
  { name: 'due_date', label: 'Due date', type: 'date', short: 'Due' },
  { name: 'max_score', label: 'Marks', type: 'number', min: 1, max: 100, table: false },
  { name: 'instructions', label: 'Instructions / questions', type: 'textarea', full: true, rows: 6, table: false },
  { name: 'published', label: 'Publish now (students and parents are notified)', short: 'Status', type: 'checkbox', display: (r) => <StatusBadge status={r.published ? 'Published' : 'Draft'} /> },
];

export function TasksPanel() {
  const { me, go } = usePortal();
  const classes = useMyClasses();
  return (
    <CrudPanel
      resource="tasks"
      title="Class exercises & assignments"
      subtitle="Create, publish and manage work for your classes."
      icon={NotebookPen}
      createLabel="Task"
      params={{ teacher_id: me.profile.id }}
      defaults={{ type: 'Homework', max_score: 10, published: 1, due_date: todayISO() }}
      fields={taskFields(me, classes)}
      filters={[
        { name: 'class_id', label: 'Class', options: opt(classes) },
        { name: 'type', label: 'Type', options: ['Class Exercise', 'Homework', 'Assignment'] },
      ]}
      rowActions={(r) => <button className="p-btn p-btn--soft p-btn--xs" onClick={() => { sessionStorage.setItem('schooltrack_task', r.id); go('submissions'); }}>Submissions</button>}
    />
  );
}
