import { UserCheck } from 'lucide-react';
import CrudPanel from '../../../components/portal/CrudPanel';
import { loginFields, makeLogin } from './helpers';

export function TeachersPanel() {
  return (
    <CrudPanel
      resource="teachers" title="Teachers & staff" avatar="indigo" subtitle="Staff records, website profiles and portal access." icon={UserCheck} createLabel="Teacher"
      defaults={{ title: 'Ms.', show_on_website: 0 }}
      fields={[
        { name: 'title', label: 'Title', type: 'select', options: ['Mr.', 'Mrs.', 'Ms.', 'Dr.'], table: false },
        { name: 'name', label: 'Full name', required: true },
        { name: 'staff_no', label: 'Staff ID', short: 'Staff ID' },
        { name: 'role_title', label: 'Position', placeholder: 'e.g. Mathematics Teacher' },
        { name: 'phone', label: 'Phone' },
        { name: 'email', label: 'Email', type: 'email', table: false },
        { name: 'qualification', label: 'Qualification', table: false },
        { name: 'bio', label: 'Short biography', type: 'textarea', table: false, full: true },
        { name: 'photo', label: 'Photo', type: 'image', table: false, full: true },
        { name: 'show_on_website', label: 'Show on the public website', short: 'Website', type: 'checkbox' },
        ...loginFields('teacher'),
      ]}
      afterSave={makeLogin('teacher')}
    />
  );
}
