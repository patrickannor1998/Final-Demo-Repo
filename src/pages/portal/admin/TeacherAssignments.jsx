import { Layers } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { opt } from '../../../context/PortalContext';

export function AssignmentsPanel() {
  return (
    <CrudPanel
      resource="assignments" title="Teaching assignments" subtitle="Assign teachers to classes and subjects. Teachers only see the classes and students assigned here (and their own class as class teacher)." icon={Layers} createLabel="Assignment"
      filters={[{ name: 'class_id', label: 'Class', options: (l) => opt(l.classes) }, { name: 'teacher_id', label: 'Teacher', options: (l) => opt(l.teachers) }]}
      fields={[
        { name: 'class_id', label: 'Class', type: 'select', required: true, options: (l) => opt(l.classes) },
        { name: 'subject_id', label: 'Subject', type: 'select', required: true, options: (l) => opt(l.subjects) },
        { name: 'teacher_id', label: 'Teacher', type: 'select', required: true, options: (l) => opt(l.teachers, (t) => `${t.title} ${t.name}`) },
      ]}
    />
  );
}
