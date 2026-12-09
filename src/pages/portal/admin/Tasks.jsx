import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { PageHeader, StatusBadge, Tabs } from '../../../components/portal/ui';
import { opt } from '../../../context/PortalContext';
import { SubmissionsReview } from '../teacher/Submissions';

export function TasksAdmin() {
  const [tab, setTab] = useState('Tasks');
  return (
    <>
      <PageHeader title="Assignments & exercises" subtitle="Monitor homework, class exercises and assignments set across the school." icon={ClipboardList} />
      <div className="p-tabs-top"><Tabs tabs={['Tasks', 'Submissions']} value={tab} onChange={setTab} /></div>
      {tab === 'Tasks' ? (
        <CrudPanel
          resource="tasks" header={false} createLabel="Task" defaults={{ type: 'Homework', max_score: 10, published: 1 }}
          filters={[{ name: 'class_id', label: 'Class', options: (l) => opt(l.classes) }, { name: 'type', label: 'Type', options: ['Class Exercise', 'Homework', 'Assignment'] }]}
          fields={[
            { name: 'title', label: 'Title', required: true, full: true },
            { name: 'type', label: 'Type', type: 'select', required: true, options: ['Class Exercise', 'Homework', 'Assignment'] },
            { name: 'class_id', label: 'Class', type: 'select', required: true, options: (l) => opt(l.classes) },
            { name: 'subject_id', label: 'Subject', type: 'select', required: true, options: (l) => opt(l.subjects) },
            { name: 'teacher_id', label: 'Teacher', type: 'select', options: (l) => opt(l.teachers) },
            { name: 'due_date', label: 'Due date', type: 'date', short: 'Due' },
            { name: 'max_score', label: 'Marks', type: 'number', table: false },
            { name: 'instructions', label: 'Instructions', type: 'textarea', full: true, table: false },
            { name: 'published', label: 'Published', short: 'Status', type: 'checkbox', display: (r) => <StatusBadge status={r.published ? 'Published' : 'Draft'} /> },
          ]}
        />
      ) : <SubmissionsReview />}
    </>
  );
}
