import { Library } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { opt, usePortal } from '../../../context/PortalContext';
import { useMyClasses } from '../../../hooks/useMyClasses';
import { subjectsFor } from './helpers';

export function ResourcesPanel() {
  const { me } = usePortal();
  const classes = useMyClasses();
  return (
    <CrudPanel
      resource="resources"
      title="Learning resources"
      subtitle="Share notes, worksheets and useful links with your classes."
      icon={Library}
      createLabel="Resource"
      params={{ teacher_id: me.profile.id }}
      defaults={{ type: 'Notes' }}
      fields={[
        { name: 'title', label: 'Title', required: true, full: true },
        { name: 'class_id', label: 'Class', type: 'select', required: true, options: opt(classes) },
        { name: 'subject_id', label: 'Subject', type: 'select', required: true, options: (l, v = {}) => opt(subjectsFor(me, l, v.class_id)), display: (r, l) => l.subjectMap[r.subject_id]?.name },
        { name: 'type', label: 'Type', type: 'select', options: ['Notes', 'Worksheet', 'Link', 'Video', 'Past questions'] },
        { name: 'url', label: 'Link (optional)', type: 'url', full: true, table: false, placeholder: 'https://…' },
        { name: 'description', label: 'Description', type: 'textarea', full: true },
      ]}
    />
  );
}
