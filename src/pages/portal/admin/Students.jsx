import { GraduationCap } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { opt } from '../../../context/PortalContext';
import { useApi } from '../../../hooks/useApi';
import { todayISO } from '../../../lib/format';
import { loginFields, makeLogin } from './helpers';

export function StudentsPanel() {
  const { data: parents } = useApi('/r/parents');
  const parentOpts = opt(parents || [], (p) => `${p.name} (${p.phone || 'no phone'})`);
  return (
    <CrudPanel
      resource="students" title="Students" avatar="teal" subtitle="Admit, update and manage every pupil's record." icon={GraduationCap} createLabel="Student"
      defaults={{ gender: 'Female', admission_date: todayISO() }}
      filters={[{ name: 'class_id', label: 'Class', options: (l) => opt(l.classes) }]}
      fields={[
        { name: 'name', label: 'Full name', required: true },
        { name: 'student_no', label: 'Student ID', required: true, short: 'ID' },
        { name: 'class_id', label: 'Class', type: 'select', required: true, options: (l) => opt(l.classes) },
        { name: 'parent_id', label: 'Parent / guardian', short: 'Parent', type: 'select', options: parentOpts, display: (r) => (parents || []).find((p) => p.id === r.parent_id)?.name || '—' },
        { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male'] },
        { name: 'dob', label: 'Date of birth', type: 'date', table: false },
        { name: 'house', label: 'House', table: false },
        { name: 'admission_date', label: 'Admission date', type: 'date', table: false },
        { name: 'photo', label: 'Photo', type: 'image', table: false, full: true },
        { name: 'medical_notes', label: 'Medical notes / allergies', type: 'textarea', table: false, full: true },
        ...loginFields('student'),
      ]}
      afterSave={makeLogin('student')}
    />
  );
}
